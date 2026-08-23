from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# ContentBlock schemas
# ---------------------------------------------------------------------------


class ContentBlockCreate(BaseModel):
    lesson_id: int
    block_type: str
    content: str | None = None
    order_index: int = 0


class ContentBlockResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    lesson_id: int
    block_type: str
    content: str | None = None
    order_index: int
    created_at: datetime


# ---------------------------------------------------------------------------
# Lesson schemas
# ---------------------------------------------------------------------------


class LessonCreate(BaseModel):
    module_id: int
    title: str
    order_index: int = 0
    is_published: bool = False
    lesson_type: str = "reading"


class LessonUpdate(BaseModel):
    title: str | None = None
    order_index: int | None = None
    is_published: bool | None = None
    lesson_type: str | None = None


class LessonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    module_id: int
    title: str
    lesson_type: str
    order_index: int
    is_published: bool
    created_at: datetime


class LessonDetailResponse(LessonResponse):
    content_blocks: list[ContentBlockResponse] = []
