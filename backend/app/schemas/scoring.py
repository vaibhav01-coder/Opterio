"""Pydantic schemas for Layer 5 – ML/Behavior Scoring API.

Covers:
  - ScoringRunRequest (POST /api/scoring/run)
  - ScoringModelResponse
  - VulnerabilityScoreResponse
  - UserBehaviorSnapshotResponse
  - ScoringRunResponse / ScoringRunDetailResponse
  - UserScoringHistoryResponse
  - OrgScoringSummaryResponse
"""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ScoringRunRequest(BaseModel):
    org_id: int | None = None
    period_start: datetime
    period_end: datetime


class ScoringModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    version: str
    description: str | None = None
    is_active: bool
    created_at: datetime


class VulnerabilityScoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    snapshot_id: int | None = None
    user_id: int
    org_id: int
    score: float
    risk_level: str
    computed_at: datetime


class UserBehaviorSnapshotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    run_id: int
    user_id: int
    org_id: int
    click_rate: float | None = None
    report_rate: float | None = None
    avg_response_time: float | None = None
    training_completion: float | None = None
    quiz_accuracy: float | None = None
    trend: str | None = None
    created_at: datetime


class SnapshotWithScoreResponse(UserBehaviorSnapshotResponse):
    vulnerability_score: VulnerabilityScoreResponse | None = None


class ScoringRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    model_id: int
    org_id: int | None = None
    run_type: str
    period_start: datetime | None = None
    period_end: datetime | None = None
    status: str
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime


class ScoringRunDetailResponse(ScoringRunResponse):
    snapshots: list[UserBehaviorSnapshotResponse] = []
    vulnerability_scores: list[VulnerabilityScoreResponse] = []


class UserScoringHistoryItem(BaseModel):
    snapshot: UserBehaviorSnapshotResponse
    score: VulnerabilityScoreResponse


class UserScoringHistoryResponse(BaseModel):
    user_id: int
    history: list[UserScoringHistoryItem] = []


class MemberLatestScore(BaseModel):
    user_id: int
    email: str | None = None
    full_name: str | None = None
    score: float
    risk_level: str
    trend: str | None = None
    computed_at: datetime
    snapshot_id: int | None = None


class OrgScoringSummaryResponse(BaseModel):
    org_id: int
    total_employees: int
    risk_counts: dict[str, int]
    employees: list[MemberLatestScore] = []
