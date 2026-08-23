from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# Lesson (nested, lightweight — used inside ModuleDetailResponse)
# ---------------------------------------------------------------------------


class LessonSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    title: str
    lesson_type: str
    order_index: int
    is_published: bool
    created_at: datetime
    is_completed: bool = False



# ---------------------------------------------------------------------------
# Module schemas
# ---------------------------------------------------------------------------


class ModuleCreate(BaseModel):
    title: str
    description: str | None = None
    course_id: int | None = None
    difficulty: str = "beginner"
    module_type: str = "training"
    order_index: int = 0
    is_published: bool = False
    is_active: bool = True
    org_id: int | None = None  # honoured for super_admin only; ignored for org_admin


class ModuleUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    course_id: int | None = None
    difficulty: str | None = None
    module_type: str | None = None
    order_index: int | None = None
    is_published: bool | None = None
    is_active: bool | None = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int
    course_id: int | None = None
    title: str
    description: str | None = None
    difficulty: str
    module_type: str = "training"
    order_index: int
    is_published: bool
    is_active: bool
    created_at: datetime


class ModuleDetailResponse(ModuleResponse):
    lessons: list[LessonSummary] = []
