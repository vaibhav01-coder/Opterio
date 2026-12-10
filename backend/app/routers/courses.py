from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Course, Module, User
from app.models.training import UserLessonProgress
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.courses import (
    CourseCreate,
    CourseDetailResponse,
    CourseResponse,
    CourseUpdate,
    LessonSummaryWithQuiz,
    ModuleSummaryWithLessons,
)

router = APIRouter(prefix="/api/courses", tags=["courses"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    """Wrap a successful response in the project envelope."""
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _get_course_or_404(course_id: int, db: Session) -> Course:
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found",
        )
    return course


def _assert_org_access(course: Course, current_user: User) -> None:
    """Deny access when a non-super-admin tries to access another org's course."""
    if current_user.role == "super_admin":
        return
    if course.org_id is not None and course.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


# ---------------------------------------------------------------------------
# GET /api/courses/
# ---------------------------------------------------------------------------


@router.get("/")
def list_courses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List courses for the current user's org.

    - super_admin: sees all courses across every org.
    - org_admin: sees all courses (published + drafts) for their org.
    - member: sees only published courses for their org.
    """
    query = db.query(Course)

    if current_user.role == "super_admin":
        pass  # no org filter — super_admin sees everything
    else:
        query = query.filter(Course.org_id == current_user.org_id)
        if current_user.role not in ("org_admin",):
            # regular members only see published courses
            query = query.filter(Course.is_published == True)  # noqa: E712

    courses = query.order_by(Course.order_index, Course.created_at).all()
    return _ok([CourseResponse.model_validate(c) for c in courses])


# ---------------------------------------------------------------------------
# GET /api/courses/{course_id}
# ---------------------------------------------------------------------------


@router.get("/{course_id}")
def get_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return full course detail including nested modules.

    Each lesson object includes ``is_completed`` set to ``True`` when the
    current user has a completed UserLessonProgress row for that lesson.
    """
    course = _get_course_or_404(course_id, db)
    _assert_org_access(course, current_user)

    # members only see the course if it's published
    if current_user.role not in ("org_admin", "super_admin") and not course.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found",
        )

    # Build the set of lesson IDs completed by this user so we can annotate
    # each lesson with is_completed without a per-lesson round-trip.
    all_lesson_ids = [
        les.id
        for mod in course.modules
        for les in mod.lessons
    ]
    completed_lesson_ids: set[int] = set()
    if all_lesson_ids:
        rows = (
            db.query(UserLessonProgress)
            .filter(
                UserLessonProgress.user_id == current_user.id,
                UserLessonProgress.lesson_id.in_(all_lesson_ids),
                UserLessonProgress.completed_at.isnot(None),
            )
            .all()
        )
        completed_lesson_ids = {r.lesson_id for r in rows}

    # Manually build the response so we can inject is_completed per lesson.
    modules_out = []
    for mod in course.modules:
        lessons_out = []
        for les in mod.lessons:
            les_data = LessonSummaryWithQuiz.model_validate(les)
            les_data.is_completed = les.id in completed_lesson_ids
            lessons_out.append(les_data)
        mod_data = ModuleSummaryWithLessons.model_validate(mod)
        mod_data.lessons = lessons_out
        modules_out.append(mod_data)

    course_data = CourseDetailResponse.model_validate(course)
    course_data.modules = modules_out
    return _ok(course_data)


# ---------------------------------------------------------------------------
# POST /api/courses/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_course(
    course_in: CourseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new course scoped to the current user's org.

    Requires org_admin or super_admin.
    """
    # super_admin can target any org via the request body;
    # org_admin is always pinned to their own org regardless of input.
    org_id = (
        course_in.org_id if current_user.role == "super_admin" else current_user.org_id
    )
    course = Course(
        org_id=org_id,
        title=course_in.title,
        description=course_in.description,
        is_published=course_in.is_published,
        order_index=course_in.order_index,
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _ok(CourseResponse.model_validate(course), "Course created successfully")


# ---------------------------------------------------------------------------
# PUT /api/courses/{course_id}
# ---------------------------------------------------------------------------


@router.put("/{course_id}")
def update_course(
    course_id: int,
    course_in: CourseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing course.

    Requires org_admin or super_admin.
    """
    course = _get_course_or_404(course_id, db)
    _assert_org_access(course, current_user)

    if course_in.title is not None:
        course.title = course_in.title
    if course_in.description is not None:
        course.description = course_in.description
    if course_in.is_published is not None:
        course.is_published = course_in.is_published
    if course_in.order_index is not None:
        course.order_index = course_in.order_index

    db.commit()
    db.refresh(course)
    return _ok(CourseResponse.model_validate(course), "Course updated successfully")


# ---------------------------------------------------------------------------
# DELETE /api/courses/{course_id}
# ---------------------------------------------------------------------------


@router.delete("/{course_id}", status_code=status.HTTP_200_OK)
def delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a course.

    Requires org_admin or super_admin.
    """
    course = _get_course_or_404(course_id, db)
    _assert_org_access(course, current_user)

    db.delete(course)
    db.commit()
    return _ok(None, f"Course '{course.title}' deleted successfully")
