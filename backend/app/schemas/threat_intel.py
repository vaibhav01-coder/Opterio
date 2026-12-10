from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class RawThreatDataCreate(BaseModel):
    source: str
    raw_payload: dict[str, Any]
    url_hash: str


class RawThreatDataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
    raw_payload: dict[str, Any]
    url_hash: str
    fetched_at: datetime


class ThreatIntelCreate(BaseModel):
    raw_data_id: int
    threat_type: str
    severity: int = Field(ge=1, le=10)
    summary: str
    tags: str | None = None
    embedding: str | None = None


class ThreatIntelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    raw_data_id: int
    threat_type: str
    severity: int
    summary: str
    tags: str | None = None
    embedding: str | None = None
    processed_at: datetime
