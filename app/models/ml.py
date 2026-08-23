import enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base
from app.models import utc_now


class RiskLevel(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class BehaviorTrend(str, enum.Enum):
    improving = "improving"
    declining = "declining"
    stable = "stable"


class ScoringRunType(str, enum.Enum):
    monthly = "monthly"
    on_demand = "on_demand"
    triggered = "triggered"


class ScoringRunStatus(str, enum.Enum):
    pending = "pending"
    running = "running"
    completed = "completed"
    failed = "failed"


class ScoringModel(Base):
    __tablename__ = "scoring_models"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    version = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    runs = relationship("ScoringRun", back_populates="model")


class ScoringRun(Base):
    __tablename__ = "scoring_runs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    model_id = Column(Integer, ForeignKey("scoring_models.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    run_type = Column(Enum(ScoringRunType), nullable=False)
    period_start = Column(DateTime, nullable=True)
    period_end = Column(DateTime, nullable=True)
    status = Column(
        Enum(ScoringRunStatus),
        nullable=False,
        default=ScoringRunStatus.pending,
    )
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    model = relationship("ScoringModel", back_populates="runs")
    organization = relationship("Organization")
    snapshots = relationship("UserBehaviorSnapshot", back_populates="run")


class UserBehaviorSnapshot(Base):
    __tablename__ = "user_behavior_snapshots"

    id = Column(Integer, primary_key=True, autoincrement=True)
    run_id = Column(Integer, ForeignKey("scoring_runs.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    click_rate = Column(Float, nullable=True)
    report_rate = Column(Float, nullable=True)
    avg_response_time = Column(Float, nullable=True)
    training_completion = Column(Float, nullable=True)
    quiz_accuracy = Column(Float, nullable=True)
    trend = Column(Enum(BehaviorTrend, name="trend_enum"), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    run = relationship("ScoringRun", back_populates="snapshots")
    user = relationship("User")
    organization = relationship("Organization")
    vulnerability_scores = relationship(
        "VulnerabilityScore",
        back_populates="snapshot",
    )


class VulnerabilityScore(Base):
    __tablename__ = "vulnerability_scores"

    id = Column(Integer, primary_key=True, autoincrement=True)
    snapshot_id = Column(
        Integer,
        ForeignKey("user_behavior_snapshots.id"),
        nullable=True,
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    score = Column(Float, nullable=False)
    risk_level = Column(Enum(RiskLevel, name="risk_level_enum"), nullable=False)
    computed_at = Column(DateTime, default=utc_now)

    snapshot = relationship("UserBehaviorSnapshot", back_populates="vulnerability_scores")
    user = relationship("User")
    organization = relationship("Organization")
