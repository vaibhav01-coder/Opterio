"""Pydantic schemas for Layer 4 – Reports API.

Covers:
  - ReportTemplate (CRUD)
  - Report (list / detail / generate / delete)
  - ReportSection + ReportMetric (nested inside report detail)
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


# ---------------------------------------------------------------------------
# ReportTemplate schemas
# ---------------------------------------------------------------------------


class ReportTemplateCreate(BaseModel):
    name: str
    report_type: str  # employee | company | campaign
    description: str | None = None
    # org_id honoured for super_admin; org_admin is pinned to their own org
    org_id: int | None = None


class ReportTemplateUpdate(BaseModel):
    name: str | None = None
    report_type: str | None = None
    description: str | None = None


class ReportTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int | None = None
    name: str
    report_type: str
    description: str | None = None
    created_at: datetime


# ---------------------------------------------------------------------------
# ReportMetric schemas  (leaf — nested inside section)
# ---------------------------------------------------------------------------


class ReportMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    label: str
    value: float | None = None
    value_text: str | None = None
    unit: str | None = None
    created_at: datetime


# ---------------------------------------------------------------------------
# ReportSection schemas  (nested inside report detail)
# ---------------------------------------------------------------------------


class ReportSectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    order_index: int
    created_at: datetime
    metrics: list[ReportMetricResponse] = []


# ---------------------------------------------------------------------------
# Report schemas
# ---------------------------------------------------------------------------


class ReportGenerateRequest(BaseModel):
    report_type: str  # employee | company | campaign
    period_start: datetime
    period_end: datetime
    template_id: int | None = None
    # Optional: super_admin can specify target org for company reports
    org_id: int | None = None
    # Required for report_type == "employee"
    user_id: int | None = None
    # Required for report_type == "campaign"
    campaign_id: int | None = None


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    org_id: int
    template_id: int | None = None
    generated_by: int | None = None
    report_type: str
    pdf_url: str | None = None
    period_start: datetime | None = None
    period_end: datetime | None = None
    created_at: datetime


class ReportDetailResponse(ReportResponse):
    sections: list[ReportSectionResponse] = []
