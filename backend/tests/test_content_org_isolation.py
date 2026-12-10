"""Regression tests: multi-tenant org-isolation on modules & lessons routers."""

import os

os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.main import app
from app.models import Organization, User
from app.models.training import Course, Difficulty, Lesson, Module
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
    lesson2 = Lesson(module_id=mod2.id, title="Lesson 2", is_published=True)
    db.add_all([lesson1, lesson2])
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
        "lesson2": lesson2,
    }


def _make_client(db, acting_user: User) -> TestClient:
    app.dependency_overrides[get_db] = lambda: (yield db)
    app.dependency_overrides[get_current_user] = lambda: acting_user
    return TestClient(app, raise_server_exceptions=True)


class TestModuleOrgIsolation:
    def test_create_module_cross_org_course_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/modules/",
            json={
                "course_id": seed["course2"].id,
                "org_id": seed["org1"].id,
                "title": "Injected Module",
            },
        )
        assert resp.status_code == 403, resp.text

    def test_create_module_nonexistent_course_returns_404(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/modules/",
            json={"course_id": 999999, "title": "Missing Course"},
        )
        assert resp.status_code == 404, resp.text

    def test_create_module_same_org_returns_201_and_derives_org_from_course(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/modules/",
            json={
                "course_id": seed["course1"].id,
                "org_id": seed["org2"].id,  # spoofed org_id must be ignored
                "title": "Valid Module",
            },
        )
        assert resp.status_code == 201, resp.text
        assert resp.json()["data"]["org_id"] == seed["org1"].id

    def test_create_module_super_admin_can_target_any_course(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])
        resp = client.post(
            "/api/modules/",
            json={
                "course_id": seed["course2"].id,
                "title": "SA Module",
            },
        )
        assert resp.status_code == 201, resp.text
        assert resp.json()["data"]["org_id"] == seed["org2"].id

    def test_update_module_move_to_cross_org_course_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.put(
            f"/api/modules/{seed['mod1'].id}",
            json={"course_id": seed["course2"].id},
        )
        assert resp.status_code == 403, resp.text


class TestLessonOrgIsolation:
    def test_create_lesson_cross_org_module_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/lessons/",
            json={"module_id": seed["mod2"].id, "title": "Cross-Org Lesson"},
        )
        assert resp.status_code == 403, resp.text

    def test_create_lesson_same_org_returns_201(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/lessons/",
            json={"module_id": seed["mod1"].id, "title": "Same-Org Lesson"},
        )
        assert resp.status_code == 201, resp.text

    def test_add_content_block_cross_org_lesson_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            f"/api/lessons/{seed['lesson2'].id}/content-blocks/",
            json={
                "lesson_id": seed["lesson2"].id,
                "block_type": "text",
                "content": "Cross-org block",
                "order_index": 0,
            },
        )
        assert resp.status_code == 403, resp.text

    def test_add_content_block_same_org_returns_201(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            f"/api/lessons/{seed['lesson1'].id}/content-blocks/",
            json={
                "lesson_id": seed["lesson1"].id,
                "block_type": "text",
                "content": "Same-org block",
                "order_index": 0,
            },
        )
        assert resp.status_code == 201, resp.text

    def test_update_lesson_cross_org_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.put(
            f"/api/lessons/{seed['lesson2'].id}",
            json={"title": "Hijacked"},
        )
        assert resp.status_code == 403, resp.text
