from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    title: str
    lesson_type: str
    order_index: int
    is_published: bool
    created_at: datetime


class UserProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    module_id: int
    completion_percent: float
    completed: bool
    time_spent_seconds: int
    last_accessed_at: datetime | None = None
    completed_at: datetime | None = None


class UserLessonProgressCreate(BaseModel):
    user_id: int
    lesson_id: int
    completed_at: datetime | None = None
    time_spent_seconds: int = 0


class UserLessonProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    lesson_id: int
    completed_at: datetime | None = None
    time_spent_seconds: int
    created_at: datetime
