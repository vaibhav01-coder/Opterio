from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SimulationResultCreate(BaseModel):
    simulation_id: int
    user_id: int
    campaign_id: int | None = None
    action: str | None = None
    responded_at: datetime | None = None


class SimulationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    simulation_id: int
    user_id: int
    campaign_id: int | None = None
    action: str | None = None
    responded_at: datetime | None = None
