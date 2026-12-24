"""Router: /api/quiz-questions

CRUD for QuizQuestion and QuizAnswer records.
All write operations require org_admin or super_admin.
All operations enforce multi-tenant org-isolation by verifying
  QuizQuestion → Module.org_id == current_user.org_id
(super_admin bypasses the check).
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Module, User
from app.models.training import ContentBlock, Lesson, QuizAnswer, QuizQuestion
from app.routers import get_current_user, get_db, require_org_admin
# TODO: move to a shared org-access module when helpers are consolidated
from app.routers.lessons import _assert_org_access as _assert_module_org_access
from app.schemas.quiz import (
    QuizAnswerCreate,
    QuizAnswerResponse,
    QuizQuestionCreate,
    QuizQuestionResponse,
    QuizQuestionUpdate,
)

router = APIRouter(prefix="/api/quiz-questions", tags=["quiz-questions"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    """Wrap a successful response in the project envelope."""
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _get_question_or_404(question_id: int, db: Session) -> QuizQuestion:
    question = db.query(QuizQuestion).filter(QuizQuestion.id == question_id).first()
    if question is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz question not found",
        )
    return question


def _assert_org_access(question: QuizQuestion, current_user: User, db: Session) -> None:
    """Deny access when a non-super-admin tries to access another org's question.

    Isolation chain: QuizQuestion → Module.org_id.
    """
    if current_user.role == "super_admin":
        return
    module = db.query(Module).filter(Module.id == question.module_id).first()
    if module is None or module.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


def _assert_lesson_org_access(lesson_id: int, current_user: User, db: Session) -> None:
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found",
        )
    module = db.query(Module).filter(Module.id == lesson.module_id).first()
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )
    _assert_module_org_access(module, current_user, db)


def _assert_content_block_org_access(
    content_block_id: int, current_user: User, db: Session
) -> None:
    block = db.query(ContentBlock).filter(ContentBlock.id == content_block_id).first()
    if block is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Content block not found",
        )
    _assert_lesson_org_access(block.lesson_id, current_user, db)


# ---------------------------------------------------------------------------
# POST /api/quiz-questions/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_quiz_question(
    question_in: QuizQuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new quiz question inside an existing module.

    Requires org_admin or super_admin.
    The question's module must belong to the current user's org.
    """
    module = db.query(Module).filter(Module.id == question_in.module_id).first()
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )
    # org check on the parent module directly
    if current_user.role != "super_admin" and module.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )
    if question_in.lesson_id is not None:
        _assert_lesson_org_access(question_in.lesson_id, current_user, db)
    if question_in.content_block_id is not None:
        _assert_content_block_org_access(question_in.content_block_id, current_user, db)

    question = QuizQuestion(
        module_id=question_in.module_id,
        lesson_id=question_in.lesson_id,
        content_block_id=question_in.content_block_id,
        question_text=question_in.question_text,
        order_index=question_in.order_index,
        is_published=question_in.is_published,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return _ok(QuizQuestionResponse.model_validate(question), "Quiz question created successfully")


# ---------------------------------------------------------------------------
# GET /api/quiz-questions/{question_id}
# ---------------------------------------------------------------------------


@router.get("/{question_id}")
def get_quiz_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return a single quiz question.

    Non-super-admin users may only access questions belonging to their org.
    Members only see published questions.
    """
    question = _get_question_or_404(question_id, db)
    _assert_org_access(question, current_user, db)

    if current_user.role not in ("org_admin", "super_admin") and not question.is_published:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Quiz question not found",
        )

    return _ok(QuizQuestionResponse.model_validate(question))


# ---------------------------------------------------------------------------
# PUT /api/quiz-questions/{question_id}
# ---------------------------------------------------------------------------


@router.put("/{question_id}")
def update_quiz_question(
    question_id: int,
    question_in: QuizQuestionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing quiz question.

    Requires org_admin or super_admin.
    """
    question = _get_question_or_404(question_id, db)
    _assert_org_access(question, current_user, db)

    if question_in.lesson_id is not None:
        _assert_lesson_org_access(question_in.lesson_id, current_user, db)
    if question_in.content_block_id is not None:
        _assert_content_block_org_access(question_in.content_block_id, current_user, db)

    if question_in.question_text is not None:
        question.question_text = question_in.question_text
    if question_in.order_index is not None:
        question.order_index = question_in.order_index
    if question_in.is_published is not None:
        question.is_published = question_in.is_published
    if question_in.lesson_id is not None:
        question.lesson_id = question_in.lesson_id
    if question_in.content_block_id is not None:
        question.content_block_id = question_in.content_block_id

    db.commit()
    db.refresh(question)
    return _ok(QuizQuestionResponse.model_validate(question), "Quiz question updated successfully")


# ---------------------------------------------------------------------------
# DELETE /api/quiz-questions/{question_id}
# ---------------------------------------------------------------------------


@router.delete("/{question_id}", status_code=status.HTTP_200_OK)
def delete_quiz_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a quiz question.

    Requires org_admin or super_admin.
    """
    question = _get_question_or_404(question_id, db)
    _assert_org_access(question, current_user, db)

    db.delete(question)
    db.commit()
    return _ok(None, f"Quiz question {question_id} deleted successfully")


# ---------------------------------------------------------------------------
# POST /api/quiz-questions/{question_id}/answers
# ---------------------------------------------------------------------------


@router.post("/{question_id}/answers", status_code=status.HTTP_201_CREATED)
def add_quiz_answer(
    question_id: int,
    answer_in: QuizAnswerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Add an answer choice to a quiz question.

    Requires org_admin or super_admin.
    Enforces the same org-isolation as the parent question.
    """
    question = _get_question_or_404(question_id, db)
    _assert_org_access(question, current_user, db)

    answer = QuizAnswer(
        question_id=question_id,
        answer_text=answer_in.answer_text,
        is_correct=answer_in.is_correct,
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)
    return _ok(QuizAnswerResponse.model_validate(answer), "Answer added successfully")
