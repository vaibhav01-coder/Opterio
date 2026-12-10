"""Pydantic schemas for Layer 3 – Simulation API.

Covers:
  - SimulationTemplate (CRUD)
  - Campaign (CRUD + status transition)
  - Simulation (create / detail)
  - SimulationTarget (nested inside simulation detail)
  - SimulationEvent (log an event for a target)
"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# SimulationTemplate schemas
# ---------------------------------------------------------------------------


class SimulationTemplateCreate(BaseModel):
    name: str
    attack_type: str  # phishing | pretexting | smishing | vishing
    email_subject: str
    email_body: str
    difficulty: str = "medium"  # easy | medium | hard
    is_active: bool = True
    # org_id honoured for super_admin; ignored for org_admin (pinned to their org)
    org_id: int | None = None


class SimulationTemplateUpdate(BaseModel):
    name: str | None = None
    attack_type: str | None = None
    email_subject: str | None = None
    email_body: str | None = None
    difficulty: str | None = None
    is_active: bool | None = None


class SimulationTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int | None = None
    name: str
    attack_type: str
    email_subject: str
    email_body: str
    difficulty: str
    is_active: bool
    created_at: datetime


# ---------------------------------------------------------------------------
# Campaign schemas
# ---------------------------------------------------------------------------


class CampaignCreate(BaseModel):
    name: str
    description: str | None = None
    status: str = "draft"  # draft | scheduled | running | completed
    scheduled_at: datetime | None = None
    template_id: int | None = None
    # org_id honoured for super_admin; pinned for org_admin
    org_id: int | None = None


class CampaignUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    status: str | None = None
    scheduled_at: datetime | None = None
    template_id: int | None = None


class SimulationSummary(BaseModel):
    """Lightweight simulation row nested inside a campaign detail response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    status: str
    sent_at: datetime | None = None
    created_at: datetime


class CampaignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int
    name: str
    description: str | None = None
    status: str
    scheduled_at: datetime | None = None
    template_id: int | None = None
    created_by: int | None = None
    created_at: datetime


class CampaignDetailResponse(CampaignResponse):
    simulations: list[SimulationSummary] = []


# ---------------------------------------------------------------------------
# Simulation schemas
# ---------------------------------------------------------------------------


class SimulationCreate(BaseModel):
    campaign_id: int
    title: str
    email_body: str | None = None
    # Optionally clone body/subject from a template
    template_id: int | None = None


class SimulationSendRequest(BaseModel):
    """
    Optionally restrict the send to a specific list of user_ids.
    If omitted (or empty), all users in the org are targeted.
    """

    user_ids: list[int] | None = None


class LogEventRequest(BaseModel):
    event_type: str  # opened | clicked | submitted_data | reported | ignored
    event_metadata: dict[str, Any] | None = None


class SimulationTargetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    current_status: str
    created_at: datetime


class SimulationDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    campaign_id: int | None = None
    template_id: int | None = None
    org_id: int
    title: str
    email_body: str | None = None
    status: str
    sent_at: datetime | None = None
    created_at: datetime
    targets: list[SimulationTargetResponse] = []


class SimulationEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    target_id: int
    event_type: str
    event_metadata: dict[str, Any] | None = None
    occurred_at: datetime
