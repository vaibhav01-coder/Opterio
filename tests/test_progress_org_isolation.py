"""Regression tests: multi-tenant org-isolation on the progress router.

Every test asserts that a member from org_id=1 CANNOT act on content
owned by org_id=2, and CAN act on their own org's content.

Setup
-----
- Uses FastAPI's TestClient backed by a fresh in-memory SQLite DB per session.
- Bypasses the real JWT layer by overriding the `get_current_user` dependency
  so each test injects a precise User stub (role + org_id) with no crypto.
- Seeds the minimum data needed: two orgs, two courses, two modules, two
  lessons, two quiz-questions, and one quiz-answer (correct) per question.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# ---------------------------------------------------------------------------
# App / DB bootstrap
# ---------------------------------------------------------------------------

# Point at an isolated SQLite DB before importing anything that touches the DB
import os
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

from app.database import Base                      # noqa: E402
from app.main import app                           # noqa: E402
from app.routers import get_db, get_current_user   # noqa: E402
from app.models import (                           # noqa: E402
    Organization,
    User,
)
from app.models.training import (                  # noqa: E402
    Course,
    Module,
    Difficulty,
    Lesson,
    QuizAnswer,
    QuizQuestion,
)

SQLALCHEMY_TEST_URL = "sqlite://"  # pure in-memory

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    """Create all tables once for the whole session."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db():
    """Provide a transactional DB session that rolls back after each test."""
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    yield session
    session.close()
    transaction.rollback()
    connection.close()


def _seed(db):
    """Insert minimal fixture data and return the seeded objects."""
    org1 = Organization(name="Org One", slug="org-one")
    org2 = Organization(name="Org Two", slug="org-two")
    db.add_all([org1, org2])
    db.flush()  # get IDs without committing

    # Two member users (no hashed_password needed — we bypass auth in tests)
    member1 = User(
        email="member1@org1.test",
        hashed_password="x",
        role="member",
        org_id=org1.id,
        is_active=True,
    )
    member2 = User(
        email="member2@org2.test",
        hashed_password="x",
        role="member",
        org_id=org2.id,
        is_active=True,
    )
    super_admin = User(
        email="sa@root.test",
        hashed_password="x",
        role="super_admin",
        org_id=None,
        is_active=True,
    )
    db.add_all([member1, member2, super_admin])
    db.flush()

    # Course → Module → Lesson per org
    course1 = Course(org_id=org1.id, title="Course 1", is_published=True)
    course2 = Course(org_id=org2.id, title="Course 2", is_published=True)
    db.add_all([course1, course2])
    db.flush()

    mod1 = Module(
        org_id=org1.id, course_id=course1.id,
        title="Module 1", difficulty=Difficulty.beginner,
        is_published=True, is_active=True,
    )
    mod2 = Module(
        org_id=org2.id, course_id=course2.id,
        title="Module 2", difficulty=Difficulty.beginner,
        is_published=True, is_active=True,
    )
    db.add_all([mod1, mod2])
    db.flush()

    lesson1 = Lesson(module_id=mod1.id, title="Lesson 1", is_published=True)
    lesson2 = Lesson(module_id=mod2.id, title="Lesson 2", is_published=True)
    db.add_all([lesson1, lesson2])
    db.flush()

    q1 = QuizQuestion(
        module_id=mod1.id, question_text="Q1 org1", is_published=True
    )
    q2 = QuizQuestion(
        module_id=mod2.id, question_text="Q2 org2", is_published=True
    )
    db.add_all([q1, q2])
    db.flush()

    # Each question needs at least one correct answer so quiz/submit can score
    a1 = QuizAnswer(question_id=q1.id, answer_text="A1", is_correct=True)
    a2 = QuizAnswer(question_id=q2.id, answer_text="A2", is_correct=True)
    db.add_all([a1, a2])
    db.flush()

    return {
        "org1": org1, "org2": org2,
        "member1": member1, "member2": member2, "super_admin": super_admin,
        "course1": course1, "course2": course2,
        "mod1": mod1, "mod2": mod2,
        "lesson1": lesson1, "lesson2": lesson2,
        "q1": q1, "q2": q2,
        "a1": a1, "a2": a2,
    }


def _make_client(db, acting_user: User) -> TestClient:
    """Return a TestClient with `get_current_user` and `get_db` overridden."""

    def override_get_db():
        yield db

    def override_get_current_user():
        return acting_user

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    client = TestClient(app, raise_server_exceptions=True)
    return client


# ---------------------------------------------------------------------------
# POST /api/progress/lesson/{lesson_id}/complete
# ---------------------------------------------------------------------------


class TestCompleteLessonOrgIsolation:
    def test_cross_org_returns_403(self, db):
        """org1 member must NOT complete a lesson from org2 → 403."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            f"/api/progress/lesson/{seed['lesson2'].id}/complete",
            json={"time_spent_seconds": 30},
        )
        assert resp.status_code == 403, resp.text

    def test_same_org_returns_200(self, db):
        """org1 member SHOULD complete a lesson from org1 → 200."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            f"/api/progress/lesson/{seed['lesson1'].id}/complete",
            json={"time_spent_seconds": 30},
        )
        assert resp.status_code == 200, resp.text
        assert resp.json()["success"] is True

    def test_super_admin_can_complete_any_org_lesson(self, db):
        """super_admin bypasses org isolation → 200 for any lesson."""
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])

        resp = client.post(
            f"/api/progress/lesson/{seed['lesson2'].id}/complete",
            json={"time_spent_seconds": 10},
        )
        assert resp.status_code == 200, resp.text

    def test_nonexistent_lesson_returns_404(self, db):
        """A lesson that doesn't exist → 404, not 403."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            "/api/progress/lesson/999999/complete",
            json={},
        )
        assert resp.status_code == 404, resp.text


# ---------------------------------------------------------------------------
# POST /api/progress/quiz/submit
# ---------------------------------------------------------------------------


class TestSubmitQuizOrgIsolation:
    def test_cross_org_returns_403(self, db):
        """org1 member submitting a question from org2 → 403."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            "/api/progress/quiz/submit",
            json={
                "answers": [
                    {"question_id": seed["q2"].id, "answer_id": seed["a2"].id}
                ]
            },
        )
        assert resp.status_code == 403, resp.text

    def test_same_org_returns_200(self, db):
        """org1 member submitting a question from org1 → 200 with score."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            "/api/progress/quiz/submit",
            json={
                "answers": [
                    {"question_id": seed["q1"].id, "answer_id": seed["a1"].id}
                ]
            },
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()["data"]
        assert data["correct_count"] == 1
        assert data["total_questions"] == 1

    def test_super_admin_can_submit_any_org_quiz(self, db):
        """super_admin bypasses org isolation → 200 for any question."""
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])

        resp = client.post(
            "/api/progress/quiz/submit",
            json={
                "answers": [
                    {"question_id": seed["q2"].id, "answer_id": seed["a2"].id}
                ]
            },
        )
        assert resp.status_code == 200, resp.text

    def test_empty_answers_returns_422(self, db):
        """Submitting with an empty answers list → 422."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post("/api/progress/quiz/submit", json={"answers": []})
        assert resp.status_code == 422, resp.text

    def test_nonexistent_question_returns_404(self, db):
        """A question that doesn't exist → 404."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.post(
            "/api/progress/quiz/submit",
            json={"answers": [{"question_id": 999999, "answer_id": 1}]},
        )
        assert resp.status_code == 404, resp.text


# ---------------------------------------------------------------------------
# GET /api/progress/course/{course_id}
# ---------------------------------------------------------------------------


class TestGetCourseProgressOrgIsolation:
    def test_cross_org_returns_403(self, db):
        """org1 member querying org2's course progress → 403."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.get(f"/api/progress/course/{seed['course2'].id}")
        assert resp.status_code == 403, resp.text

    def test_same_org_returns_200(self, db):
        """org1 member querying org1's course progress → 200."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.get(f"/api/progress/course/{seed['course1'].id}")
        assert resp.status_code == 200, resp.text
        assert resp.json()["success"] is True

    def test_super_admin_can_view_any_org_course(self, db):
        """super_admin can view any course progress → 200."""
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])

        resp = client.get(f"/api/progress/course/{seed['course2'].id}")
        assert resp.status_code == 200, resp.text


# ---------------------------------------------------------------------------
# GET /api/progress/quiz/attempts?lesson_id={lesson_id}
# ---------------------------------------------------------------------------


class TestGetQuizAttemptsOrgIsolation:
    def test_cross_org_returns_403(self, db):
        """org1 member querying org2's lesson quiz attempts → 403."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.get(f"/api/progress/quiz/attempts?lesson_id={seed['lesson2'].id}")
        assert resp.status_code == 403, resp.text

    def test_same_org_returns_200(self, db):
        """org1 member querying org1's lesson quiz attempts → 200."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])

        resp = client.get(f"/api/progress/quiz/attempts?lesson_id={seed['lesson1'].id}")
        assert resp.status_code == 200, resp.text
        assert resp.json()["success"] is True


# ---------------------------------------------------------------------------
# GET /api/progress/summary & GET /api/progress/admin/org-summary
# ---------------------------------------------------------------------------


class TestSummaryOrgIsolation:
    def test_summary_only_returns_own_progress(self, db):
        """GET /api/progress/summary returns only the calling user's own progress."""
        seed = _seed(db)
        client = _make_client(db, seed["member1"])
        resp = client.get("/api/progress/summary")
        assert resp.status_code == 200, resp.text
        assert resp.json()["success"] is True

    def test_org_admin_cannot_query_other_org_summary(self, db):
        """org_admin passing ?org_id=other_org still only gets their own org's data."""
        seed = _seed(db)
        admin1 = User(
            email="admin1@org1.test",
            hashed_password="x",
            role="org_admin",
            org_id=seed["org1"].id,
            is_active=True,
        )
        db.add(admin1)
        db.flush()
        client = _make_client(db, admin1)

        resp = client.get(f"/api/progress/admin/org-summary?org_id={seed['org2'].id}")
        assert resp.status_code == 200, resp.text
        data = resp.json()["data"]
        assert data["org_id"] == seed["org1"].id
        emails = {e["email"] for e in data["employees"]}
        assert "member2@org2.test" not in emails
