from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import ContentBlock, Course, Lesson, Module, User
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.lessons import (
    ContentBlockCreate,
    ContentBlockResponse,
    LessonCreate,
    LessonDetailResponse,
    LessonResponse,
    LessonUpdate,
)

router = APIRouter(prefix="/api/lessons", tags=["lessons"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    """Wrap a successful response in the project envelope."""
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _get_lesson_or_404(lesson_id: int, db: Session) -> Lesson:
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found",
        )
    return lesson


def _get_module_or_404(module_id: int, db: Session) -> Module:
    module = db.query(Module).filter(Module.id == module_id).first()
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )
    return module


def _assert_org_access(module: Module, current_user: User, db: Session | None = None) -> None:
    """Deny access when a non-super-admin tries to access another org's content.

    Isolation is traced through: Lesson → Module → Course → org_id.
    """
    if current_user.role == "super_admin":
        return
    if module.course_id is not None and db is not None:
        course = db.query(Course).filter(Course.id == module.course_id).first()
        if course is None or (
            course.org_id is not None and course.org_id != current_user.org_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    elif module.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


# ---------------------------------------------------------------------------
# GET /api/lessons/{lesson_id}
# ---------------------------------------------------------------------------


@router.get("/{lesson_id}")
def get_lesson(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return full lesson detail including nested content blocks.

    - member: only sees published lessons in active modules.
    - org_admin / super_admin: sees all lessons regardless of publish state.
    """
    lesson = _get_lesson_or_404(lesson_id, db)
    module = _get_module_or_404(lesson.module_id, db)
    _assert_org_access(module, current_user, db)

    if current_user.role not in ("org_admin", "super_admin"):
        if not module.is_active or not lesson.is_published:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Lesson not found",
            )

    return _ok(LessonDetailResponse.model_validate(lesson))


# ---------------------------------------------------------------------------
# POST /api/lessons/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_lesson(
    lesson_in: LessonCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new lesson inside an existing module.

    Requires org_admin or super_admin.
    """
    module = _get_module_or_404(lesson_in.module_id, db)
    _assert_org_access(module, current_user, db)

    lesson = Lesson(
        module_id=lesson_in.module_id,
        title=lesson_in.title,
        order_index=lesson_in.order_index,
        is_published=lesson_in.is_published,
        lesson_type=lesson_in.lesson_type,
    )
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    return _ok(LessonResponse.model_validate(lesson), "Lesson created successfully")


# ---------------------------------------------------------------------------
# PUT /api/lessons/{lesson_id}
# ---------------------------------------------------------------------------


@router.put("/{lesson_id}")
def update_lesson(
    lesson_id: int,
    lesson_in: LessonUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing lesson.

    Requires org_admin or super_admin.
    """
    lesson = _get_lesson_or_404(lesson_id, db)
    module = _get_module_or_404(lesson.module_id, db)
    _assert_org_access(module, current_user, db)

    if lesson_in.title is not None:
        lesson.title = lesson_in.title
    if lesson_in.order_index is not None:
        lesson.order_index = lesson_in.order_index
    if lesson_in.is_published is not None:
        lesson.is_published = lesson_in.is_published
    if lesson_in.lesson_type is not None:
        lesson.lesson_type = lesson_in.lesson_type

    db.commit()
    db.refresh(lesson)
    return _ok(LessonResponse.model_validate(lesson), "Lesson updated successfully")


# ---------------------------------------------------------------------------
# POST /api/lessons/{lesson_id}/content-blocks/
# ---------------------------------------------------------------------------


@router.post("/{lesson_id}/content-blocks/", status_code=status.HTTP_201_CREATED)
def add_content_block(
    lesson_id: int,
    block_in: ContentBlockCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Add a content block to a lesson.

    Requires org_admin or super_admin.
    """
    lesson = _get_lesson_or_404(lesson_id, db)
    module = _get_module_or_404(lesson.module_id, db)
    _assert_org_access(module, current_user, db)

    block = ContentBlock(
        lesson_id=lesson_id,
        block_type=block_in.block_type,
        content=block_in.content,
        order_index=block_in.order_index,
    )
    db.add(block)
    db.commit()
    db.refresh(block)
    return _ok(
        ContentBlockResponse.model_validate(block),
        "Content block added successfully",
    )


# ---------------------------------------------------------------------------
# DELETE /api/lessons/{lesson_id}
# ---------------------------------------------------------------------------


@router.delete("/{lesson_id}", status_code=status.HTTP_200_OK)
def delete_lesson(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a lesson and associated content blocks.

    Requires org_admin or super_admin.
    """
    lesson = _get_lesson_or_404(lesson_id, db)
    module = _get_module_or_404(lesson.module_id, db)
    _assert_org_access(module, current_user, db)

    db.delete(lesson)
    db.commit()
    return _ok(None, f"Lesson '{lesson.title}' deleted successfully")


# ---------------------------------------------------------------------------
# DELETE /api/lessons/content-blocks/{block_id}
# ---------------------------------------------------------------------------


@router.delete("/content-blocks/{block_id}", status_code=status.HTTP_200_OK)
def delete_content_block(
    block_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a single content block.

    Requires org_admin or super_admin.
    """
    block = db.query(ContentBlock).filter(ContentBlock.id == block_id).first()
    if not block:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content block not found",
        )
    lesson = _get_lesson_or_404(block.lesson_id, db)
    module = _get_module_or_404(lesson.module_id, db)
    _assert_org_access(module, current_user, db)

    db.delete(block)
    db.commit()
    return _ok(None, f"Content block {block_id} deleted successfully")

