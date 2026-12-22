"""Regression tests: module course-ownership checks on POST and PUT /api/modules/."""

import os

os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.main import app
from app.models import Organization, User
from app.models.training import Course, Difficulty, Module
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
    course1_alt = Course(org_id=org1.id, title="Course 1 Alt", is_published=True)
    course2 = Course(org_id=org2.id, title="Course 2", is_published=True)
    db.add_all([course1, course1_alt, course2])
    db.flush()

    mod1 = Module(
        org_id=org1.id,
        course_id=course1.id,
        title="Mod 1",
        difficulty=Difficulty.beginner,
        is_published=True,
        is_active=True,
    )
    db.add(mod1)
    db.flush()

    return {
        "org1": org1,
        "org2": org2,
        "admin1": admin1,
        "super_admin": super_admin,
        "course1": course1,
        "course1_alt": course1_alt,
        "course2": course2,
        "mod1": mod1,
    }


def _make_client(db, acting_user: User) -> TestClient:
    app.dependency_overrides[get_db] = lambda: (yield db)
    app.dependency_overrides[get_current_user] = lambda: acting_user
    return TestClient(app, raise_server_exceptions=True)


class TestModuleCourseOwnership:
    def test_org1_admin_post_org2_course_returns_403(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.post(
            "/api/modules/",
            json={"course_id": seed["course2"].id, "title": "Cross-Org Mod"},
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

    def test_org1_admin_put_own_module_to_org2_course_returns_403_and_leaves_unchanged(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])
        resp = client.put(
            f"/api/modules/{seed['mod1'].id}",
            json={"course_id": seed["course2"].id},
        )
        assert resp.status_code == 403, resp.text
        assert resp.json()["detail"] == "Access denied"

        db.refresh(seed["mod1"])
        assert seed["mod1"].course_id == seed["course1"].id
        assert seed["mod1"].org_id == seed["org1"].id

    def test_org1_admin_post_and_put_same_org_course_succeed(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["admin1"])

        post_resp = client.post(
            "/api/modules/",
            json={"course_id": seed["course1"].id, "title": "Same-Org Mod"},
        )
        assert post_resp.status_code == 201, post_resp.text
        created = post_resp.json()["data"]
        assert created["course_id"] == seed["course1"].id
        assert created["org_id"] == seed["org1"].id

        put_resp = client.put(
            f"/api/modules/{created['id']}",
            json={"course_id": seed["course1_alt"].id, "title": "Moved Same-Org Mod"},
        )
        assert put_resp.status_code == 200, put_resp.text
        updated = put_resp.json()["data"]
        assert updated["course_id"] == seed["course1_alt"].id
        assert updated["org_id"] == seed["org1"].id

    def test_super_admin_post_any_course_succeeds(self, db):
        seed = _seed(db)
        client = _make_client(db, seed["super_admin"])
        resp = client.post(
            "/api/modules/",
            json={"course_id": seed["course2"].id, "title": "SA Org2 Mod"},
        )
        assert resp.status_code == 201, resp.text
        assert resp.json()["data"]["org_id"] == seed["org2"].id
