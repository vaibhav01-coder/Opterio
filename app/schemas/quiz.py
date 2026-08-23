from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# QuizAnswer schemas
# ---------------------------------------------------------------------------


class QuizAnswerCreate(BaseModel):
    answer_text: str
    is_correct: bool = False


class QuizAnswerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_id: int
    answer_text: str
    is_correct: bool
    created_at: datetime


# ---------------------------------------------------------------------------
# QuizQuestion schemas
# ---------------------------------------------------------------------------


class QuizQuestionCreate(BaseModel):
    module_id: int
    lesson_id: int | None = None
    content_block_id: int | None = None
    question_text: str
    order_index: int = 0
    is_published: bool = False


class QuizQuestionUpdate(BaseModel):
    question_text: str | None = None
    order_index: int | None = None
    is_published: bool | None = None
    lesson_id: int | None = None
    content_block_id: int | None = None


class QuizQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    lesson_id: int | None = None
    content_block_id: int | None = None
    question_text: str
    order_index: int
    is_published: bool
    created_at: datetime
