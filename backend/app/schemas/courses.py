from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# Answer (nested inside question — is_correct intentionally omitted)
# ---------------------------------------------------------------------------


class QuizAnswerSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    answer_text: str


# ---------------------------------------------------------------------------
# Question (nested inside lesson — answers included, no correctness flag)
# ---------------------------------------------------------------------------


class QuizQuestionSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question_text: str
    order_index: int
    answers: list[QuizAnswerSummary] = []


# ---------------------------------------------------------------------------
# Module (nested, lightweight — used inside CourseDetailResponse)
# ---------------------------------------------------------------------------


class LessonSummaryWithQuiz(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    title: str
    lesson_type: str
    order_index: int
    is_published: bool
    created_at: datetime
    questions: list[QuizQuestionSummary] = []
    is_completed: bool = False


class ModuleSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None = None
    difficulty: str
    module_type: str = "training"
    order_index: int
    is_published: bool
    is_active: bool
    created_at: datetime


class ModuleSummaryWithLessons(ModuleSummary):
    lessons: list[LessonSummaryWithQuiz] = []


# ---------------------------------------------------------------------------
# Course schemas
# ---------------------------------------------------------------------------


class CourseCreate(BaseModel):
    title: str
    description: str | None = None
    is_published: bool = False
    order_index: int = 0
    org_id: int | None = None  # honoured for super_admin only; ignored for org_admin


class CourseUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    is_published: bool | None = None
    order_index: int | None = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int | None = None
    title: str
    description: str | None = None
    is_published: bool
    order_index: int
    created_at: datetime


class CourseDetailResponse(CourseResponse):
    modules: list[ModuleSummaryWithLessons] = []
