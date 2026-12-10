from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------


class LessonCompleteRequest(BaseModel):
    time_spent_seconds: int | None = None


class QuizAnswer(BaseModel):
    question_id: int
    answer_id: int


class QuizSubmission(BaseModel):
    answers: list[QuizAnswer]


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------


class QuizQuestionResult(BaseModel):
    question_id: int
    selected_answer_id: int
    correct_answer_id: int
    was_correct: bool


class QuizResult(BaseModel):
    total_questions: int
    correct_count: int
    score_percent: float
    results: list[QuizQuestionResult]


class ProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    module_id: int
    completion_percent: float
    completed: bool
    time_spent_seconds: int
    last_accessed_at: datetime | None = None
    completed_at: datetime | None = None


class ModuleProgressItem(BaseModel):
    module_id: int
    completion_percent: float
    completed: bool
    time_spent_seconds: int
    last_accessed_at: datetime | None = None


class CourseProgressResponse(BaseModel):
    course_id: int
    overall_completion_percent: float
    modules: list[ModuleProgressItem]


class EmployeeSummary(BaseModel):
    user_id: int
    email: str
    overall_completion_percent: float
    quiz_avg_score: float | None = None
    last_activity_at: datetime | None = None


class OrgSummaryResponse(BaseModel):
    org_id: int | None
    employees: list[EmployeeSummary]
