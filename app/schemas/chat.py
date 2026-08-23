from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ChatSessionCreate(BaseModel):
    # org_id is injected server-side from current_user.org_id — not sent by client
    org_id: int | None = None


class ChatSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    org_id: int | None = None
    started_at: datetime
    ended_at: datetime | None = None
