from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Course, Lesson, Module, User, UserLessonProgress
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.modules import (
    LessonSummary,
    ModuleCreate,
    ModuleDetailResponse,
    ModuleResponse,
    ModuleUpdate,
)

router = APIRouter(prefix="/api/modules", tags=["modules"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    """Wrap a successful response in the project envelope."""
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _get_module_or_404(module_id: int, db: Session) -> Module:
    module = db.query(Module).filter(Module.id == module_id).first()
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )
    return module


def _get_course_or_404(course_id: int, db: Session) -> Course:
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Course not found",
        )
    return course


def _assert_course_org_access(course: Course, current_user: User) -> None:
    """Deny access when a non-super-admin targets a course outside their org."""
    if current_user.role == "super_admin":
        return
    if course.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


def _assert_org_access(module: Module, current_user: User) -> None:
    """Deny access when a non-super-admin tries to access another org's module."""
    if current_user.role == "super_admin":
        return
    if module.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


# ---------------------------------------------------------------------------
# GET /api/modules/{module_id}
# ---------------------------------------------------------------------------


@router.get("/{module_id}")
def get_module(
    module_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return full module detail including nested lessons.

    - member: only sees active modules.
    - org_admin / super_admin: sees active and inactive modules.
    """
    module = _get_module_or_404(module_id, db)
    _assert_org_access(module, current_user)

    if current_user.role not in ("org_admin", "super_admin") and not module.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )

    all_lesson_ids = [les.id for les in module.lessons]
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

    lessons_out = []
    for les in module.lessons:
        les_data = LessonSummary.model_validate(les)
        les_data.is_completed = les.id in completed_lesson_ids
        lessons_out.append(les_data)

    module_data = ModuleDetailResponse.model_validate(module)
    module_data.lessons = lessons_out
    return _ok(module_data)


# ---------------------------------------------------------------------------
# GET /api/modules/{module_id}/lessons/
# ---------------------------------------------------------------------------


@router.get("/{module_id}/lessons/")
def list_module_lessons(
    module_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all lessons belonging to a module.

    - member: only sees lessons from active modules.
    - org_admin / super_admin: sees lessons from all modules.
    """
    module = _get_module_or_404(module_id, db)
    _assert_org_access(module, current_user)

    if current_user.role not in ("org_admin", "super_admin") and not module.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )

    lessons = (
        db.query(Lesson)
        .filter(Lesson.module_id == module_id)
        .order_by(Lesson.order_index, Lesson.created_at)
        .all()
    )
    return _ok([LessonSummary.model_validate(l) for l in lessons])


# ---------------------------------------------------------------------------
# POST /api/modules/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_module(
    module_in: ModuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new module scoped to the target course's org.

    Requires org_admin or super_admin.
    """
    if module_in.course_id is not None:
        course = _get_course_or_404(module_in.course_id, db)
        _assert_course_org_access(course, current_user)
        org_id = course.org_id
    else:
        org_id = (
            module_in.org_id if current_user.role == "super_admin" else current_user.org_id
        )

    module = Module(
        org_id=org_id,
        course_id=module_in.course_id,
        title=module_in.title,
        description=module_in.description,
        difficulty=module_in.difficulty,
        module_type=module_in.module_type,
        order_index=module_in.order_index,
        is_published=module_in.is_published,
        is_active=module_in.is_active,
    )
    db.add(module)
    db.commit()
    db.refresh(module)
    return _ok(ModuleResponse.model_validate(module), "Module created successfully")


# ---------------------------------------------------------------------------
# PUT /api/modules/{module_id}
# ---------------------------------------------------------------------------


@router.put("/{module_id}")
def update_module(
    module_id: int,
    module_in: ModuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing module.

    Requires org_admin or super_admin.
    """
    module = _get_module_or_404(module_id, db)
    _assert_org_access(module, current_user)

    if module_in.title is not None:
        module.title = module_in.title
    if module_in.description is not None:
        module.description = module_in.description
    if module_in.course_id is not None:
        target_course = _get_course_or_404(module_in.course_id, db)
        _assert_course_org_access(target_course, current_user)
        module.course_id = target_course.id
        module.org_id = target_course.org_id
    if module_in.difficulty is not None:
        module.difficulty = module_in.difficulty
    if module_in.module_type is not None:
        module.module_type = module_in.module_type
    if module_in.order_index is not None:
        module.order_index = module_in.order_index
    if module_in.is_published is not None:
        module.is_published = module_in.is_published
    if module_in.is_active is not None:
        module.is_active = module_in.is_active

    db.commit()
    db.refresh(module)
    return _ok(ModuleResponse.model_validate(module), "Module updated successfully")


# ---------------------------------------------------------------------------
# DELETE /api/modules/{module_id}
# ---------------------------------------------------------------------------


@router.delete("/{module_id}", status_code=status.HTTP_200_OK)
def delete_module(
    module_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a module and all associated lessons, content blocks, and quiz questions.

    Requires org_admin or super_admin.
    """
    module = _get_module_or_404(module_id, db)
    _assert_org_access(module, current_user)

    db.delete(module)
    db.commit()
    return _ok(None, f"Module '{module.title}' deleted successfully")



