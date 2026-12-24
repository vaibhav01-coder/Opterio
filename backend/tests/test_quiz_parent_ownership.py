"""Regression tests: parent ownership checks for lesson_id and content_block_id on /api/quiz-questions."""

import os

os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.main import app
from app.models import Organization, User
from app.models.training import (
    ContentBlock,
    ContentBlockType,
    Course,
    Difficulty,
    Lesson,
    Module,
    QuizQuestion,
)
from app.routers import get_current_user, get_db

SQLALCHEMY_TEST_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_TEST_URL,
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db():
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    yield session
    session.close()
    transaction.rollback()
    connection.close()


def _seed(db):
    org1 = Organization(name="Org One", slug="org-one")
    org2 = Organization(name="Org Two", slug="org-two")
    db.add_all([org1, org2])
    db.flush()

    admin1 = User(
        email="admin1@org1.test",
        hashed_password="x",
        role="org_admin",
        org_id=org1.id,
        is_active=True,
    )
    super_admin = User(
        email="sa@root.test",
        hashed_password="x",
        role="super_admin",
        org_id=None,
        is_active=True,
    )
    db.add_all([admin1, super_admin])
    db.flush()

    course1 = Course(org_id=org1.id, title="Course 1", is_published=True)
    course2 = Course(org_id=org2.id, title="Course 2", is_published=True)
    db.add_all([course1, course2])
    db.flush()

    mod1 = Module(
        org_id=org1.id,
        course_id=course1.id,
        title="Mod 1",
        difficulty=Difficulty.beginner,
        is_published=True,
        is_active=True,
    )
    mod2 = Module(
        org_id=org2.id,
        course_id=course2.id,
        title="Mod 2",
        difficulty=Difficulty.beginner,
        is_published=True,
        is_active=True,
    )
    db.add_all([mod1, mod2])
    db.flush()

    lesson1 = Lesson(module_id=mod1.id, title="Lesson 1", is_published=True)
    lesson1_alt = Lesson(module_id=mod1.id, title="Lesson 1 Alt", is_published=True)
    lesson2 = Lesson(module_id=mod2.id, title="Lesson 2", is_published=True)
    db.add_all([lesson1, lesson1_alt, lesson2])
    db.flush()

    block1 = ContentBlock(
        lesson_id=lesson1.id,
        block_type=ContentBlockType.text,
        content="Org 1 block",
        order_index=0,
    )
    block1_alt = ContentBlock(
        lesson_id=lesson1_alt.id,
        block_type=ContentBlockType.text,
        content="Org 1 alt block",
        order_index=0,
    )
    block2 = ContentBlock(
        lesson_id=lesson2.id,
        block_type=ContentBlockType.text,
        content="Org 2 block",
        order_index=0,
    )
    db.add_all([block1, block1_alt, block2])
    db.flush()

    q1 = QuizQuestion(
        module_id=mod1.id,
        lesson_id=lesson1.id,
        content_block_id=block1.id,
        question_text="Org 1 Question",
        order_index=0,
        is_published=True,
    )
    db.add(q1)
    db.flush()

    return {
        "org1": org1,
        "org2": org2,
        "admin1": admin1,
        "super_admin": super_admin,
        "course1": course1,
        "course2": course2,
        "mod1": mod1,
        "mod2": mod2,
        "lesson1": lesson1,
        "lesson1_alt": lesson1_alt,
        "lesson2": lesson2,
        "block1": block1,
        "block1_alt": block1_alt,
        "block2": block2,
        "q1": q1,
    }


def _make_client(db, acting_user: User) -> TestClient:
    app.dependency_overrides[get_db] = lambda: (yield db)
    app.dependency_overrides[get_current_user] = lambda: acting_user
    return TestClient(app, raise_server_exceptions=True)


class TestQuizParentOwnership:
    def test_org1_admin_post_org2_lesson_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/quiz-questions/",
            json={
                "module_id": seed["mod1"].id,
                "lesson_id": seed["lesson2"].id,
                "question_text": "Cross-org lesson question",
            },
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

    def test_org1_admin_put_org2_lesson_returns_403_and_leaves_unchanged(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.put(
            f"/api/quiz-questions/{seed['q1'].id}",
            json={"lesson_id": seed["lesson2"].id},
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

        db.refresh(seed["q1"])
        assert seed["q1"].lesson_id == seed["lesson1"].id

    def test_org1_admin_post_org2_content_block_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/quiz-questions/",
            json={
                "module_id": seed["mod1"].id,
                "content_block_id": seed["block2"].id,
                "question_text": "Cross-org block question",
            },
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

    def test_org1_admin_put_org2_content_block_returns_403_and_leaves_unchanged(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.put(
            f"/api/quiz-questions/{seed['q1'].id}",
            json={"content_block_id": seed["block2"].id},
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

        db.refresh(seed["q1"])
        assert seed["q1"].content_block_id == seed["block1"].id

    def test_org1_admin_post_and_put_same_org_lesson_and_block_succeed(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])

        post_resp = client.post(
            "/api/quiz-questions/",
            json={
                "module_id": seed["mod1"].id,
                "lesson_id": seed["lesson1"].id,
                "content_block_id": seed["block1"].id,
                "question_text": "Same-org question",
            },
        )
        assert post_resp.status_code == 201, post_resp.text
        created = post_resp.json()["data"]
        assert created["lesson_id"] == seed["lesson1"].id
        assert created["content_block_id"] == seed["block1"].id

        put_resp = client.put(
            f"/api/quiz-questions/{created['id']}",
            json={
                "lesson_id": seed["lesson1_alt"].id,
                "content_block_id": seed["block1_alt"].id,
                "question_text": "Updated same-org question",
            },
        )
        assert put_resp.status_code == 200, put_resp.text
        updated = put_resp.json()["data"]
        assert updated["lesson_id"] == seed["lesson1_alt"].id
        assert updated["content_block_id"] == seed["block1_alt"].id

    def test_org1_admin_post_nonexistent_lesson_returns_404(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/quiz-questions/",
            json={
                "module_id": seed["mod1"].id,
                "lesson_id": 999999,
                "question_text": "Missing lesson question",
            },
        )
        assert resp.status_code == 404, resp.text
        assert resp.json()["detail"] == "Lesson not found"

    def test_super_admin_post_any_lesson_succeeds(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])
        resp = client.post(
            "/api/quiz-questions/",
            json={
                "module_id": seed["mod2"].id,
                "lesson_id": seed["lesson2"].id,
                "question_text": "SA question",
            },
        )
        assert resp.status_code == 201, resp.text
        assert resp.json()["data"]["lesson_id"] == seed["lesson2"].id
