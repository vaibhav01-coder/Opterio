from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False)
    industry = Column(String(100), nullable=True)
    plan = Column(String(20), default="free", nullable=True)
    slug = Column(String(255), unique=True, nullable=True, index=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=True)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    role = Column(String, nullable=False, default="member")
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    provider = Column(String(20), nullable=True)
    provider_id = Column(String(255), nullable=True)
    mfa_secret = Column(String, nullable=True, default=None)
    mfa_enabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)

    lesson_progress = relationship("UserLessonProgress", back_populates="user")


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, autoincrement=True)
    token_hash = Column(String(255), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    is_revoked = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, autoincrement=True)
    token_hash = Column(String(255), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    is_used = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)


from app.models.ml import (  # noqa: E402
    BehaviorTrend,
    RiskLevel,
    ScoringModel,
    ScoringRun,
    ScoringRunStatus,
    ScoringRunType,
    UserBehaviorSnapshot,
    VulnerabilityScore,
)
from app.models.ai import (  # noqa: E402
    ChatMessage,
    ChatMessageRole,
    ChatSession,
    KnowledgeChunk,
    KnowledgeSource,
    KnowledgeSourceType,
    MessageCitation,
)
from app.models.platform import (  # noqa: E402
    AuditLog,
    EmailLog,
    EmailStatus,
    EmailType,
    Notification,
)
from app.models.threat_intel import RawThreatData, ThreatIntel  # noqa: E402
from app.models.reports import (  # noqa: E402
    Report,
    ReportMetric,
    ReportSection,
    ReportTemplate,
    ReportType,
)
from app.models.simulation import (  # noqa: E402
    AttackType,
    Campaign,
    CampaignStatus,
    Simulation,
    SimulationDifficulty,
    SimulationEvent,
    SimulationEventType,
    SimulationStatus,
    SimulationTarget,
    SimulationTargetStatus,
    SimulationTemplate,
)
from app.models.training import (  # noqa: E402
    ContentBlock,
    ContentBlockType,
    Course,
    Difficulty,
    Lesson,
    Module,
    QuizAnswer,
    QuizQuestion,
    UserLessonProgress,
    UserProgress,
    UserQuizAttempt,
)

__all__ = [
    "AttackType",
    "AuditLog",
    "BehaviorTrend",
    "Campaign",
    "CampaignStatus",
    "ChatMessage",
    "ChatMessageRole",
    "ChatSession",
    "ContentBlock",
    "ContentBlockType",
    "Course",
    "Difficulty",
    "EmailLog",
    "EmailStatus",
    "EmailType",
    "KnowledgeChunk",
    "KnowledgeSource",
    "KnowledgeSourceType",
    "Lesson",
    "MessageCitation",
    "Module",
    "Notification",
    "Organization",
    "PasswordResetToken",
    "QuizAnswer",
    "QuizQuestion",
    "RawThreatData",
    "RefreshToken",
    "Report",
    "ReportMetric",
    "ReportSection",
    "ReportTemplate",
    "ReportType",
    "RiskLevel",
    "ScoringModel",
    "ScoringRun",
    "ScoringRunStatus",
    "ScoringRunType",
    "Simulation",
    "SimulationDifficulty",
    "SimulationEvent",
    "SimulationEventType",
    "SimulationStatus",
    "SimulationTarget",
    "SimulationTargetStatus",
    "SimulationTemplate",
    "ThreatIntel",
    "User",
    "UserLessonProgress",
    "UserBehaviorSnapshot",
    "UserProgress",
    "UserQuizAttempt",
    "VulnerabilityScore",
]
