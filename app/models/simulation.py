import enum

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    JSON,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database import Base
from app.models import utc_now


class AttackType(str, enum.Enum):
    phishing = "phishing"
    pretexting = "pretexting"
    smishing = "smishing"
    vishing = "vishing"


class SimulationDifficulty(str, enum.Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


class CampaignStatus(str, enum.Enum):
    draft = "draft"
    scheduled = "scheduled"
    running = "running"
    completed = "completed"


class SimulationStatus(str, enum.Enum):
    draft = "draft"
    sent = "sent"
    completed = "completed"


class SimulationTargetStatus(str, enum.Enum):
    pending = "pending"
    sent = "sent"
    opened = "opened"
    clicked = "clicked"
    reported = "reported"
    no_action = "no_action"


class SimulationEventType(str, enum.Enum):
    sent = "sent"
    opened = "opened"
    clicked = "clicked"
    submitted_data = "submitted_data"
    reported = "reported"
    ignored = "ignored"


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(Integer, primary_key=True, autoincrement=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    template_id = Column(
        Integer,
        ForeignKey("simulation_templates.id"),
        nullable=True,
    )
    status = Column(
        Enum(CampaignStatus),
        nullable=False,
        default=CampaignStatus.draft,
    )
    scheduled_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    organization = relationship("Organization")
    creator = relationship("User")
    template = relationship("SimulationTemplate", back_populates="campaigns")
    simulations = relationship("Simulation", back_populates="campaign")


class SimulationTemplate(Base):
    __tablename__ = "simulation_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    name = Column(String, nullable=False)
    attack_type = Column(Enum(AttackType), nullable=False)
    email_subject = Column(String, nullable=False)
    email_body = Column(Text, nullable=False)
    difficulty = Column(
        Enum(SimulationDifficulty),
        nullable=False,
        default=SimulationDifficulty.medium,
    )
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    organization = relationship("Organization")
    campaigns = relationship("Campaign", back_populates="template")
    simulations = relationship("Simulation", back_populates="template")


class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=True)
    template_id = Column(Integer, ForeignKey("simulation_templates.id"), nullable=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    title = Column(String, nullable=False)
    email_body = Column(Text, nullable=True)
    status = Column(
        Enum(SimulationStatus),
        nullable=False,
        default=SimulationStatus.draft,
    )
    sent_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    campaign = relationship("Campaign", back_populates="simulations")
    template = relationship("SimulationTemplate", back_populates="simulations")
    organization = relationship("Organization")
    targets = relationship("SimulationTarget", back_populates="simulation")


class SimulationTarget(Base):
    __tablename__ = "simulation_targets"

    id = Column(Integer, primary_key=True, autoincrement=True)
    simulation_id = Column(Integer, ForeignKey("simulations.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    current_status = Column(
        Enum(SimulationTargetStatus),
        nullable=False,
        default=SimulationTargetStatus.pending,
    )
    created_at = Column(DateTime, default=utc_now)

    simulation = relationship("Simulation", back_populates="targets")
    user = relationship("User")
    events = relationship("SimulationEvent", back_populates="target")


class SimulationEvent(Base):
    __tablename__ = "simulation_events"

    id = Column(Integer, primary_key=True, autoincrement=True)
    target_id = Column(Integer, ForeignKey("simulation_targets.id"), nullable=False)
    event_type = Column(Enum(SimulationEventType), nullable=False)
    event_metadata = Column(JSON, nullable=True)
    occurred_at = Column(DateTime, default=utc_now)

    target = relationship("SimulationTarget", back_populates="events")
