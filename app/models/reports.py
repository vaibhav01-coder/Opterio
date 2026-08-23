import enum

from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from app.database import Base
from app.models import utc_now


class ReportType(str, enum.Enum):
    employee = "employee"
    company = "company"
    campaign = "campaign"


class ReportTemplate(Base):
    __tablename__ = "report_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    name = Column(String, nullable=False)
    report_type = Column(Enum(ReportType), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    organization = relationship("Organization")
    reports = relationship("Report", back_populates="template")


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    # template_id was missing from the DB; added via migration
    # add_template_id_to_reports.py
    template_id = Column(Integer, ForeignKey("report_templates.id"), nullable=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=False)
    generated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    report_type = Column(Enum(ReportType), nullable=False)
    # `data` JSON column exists in DB (legacy) — declared here to keep model in sync
    data = Column(JSON, nullable=True)
    pdf_url = Column(String, nullable=True)
    period_start = Column(DateTime, nullable=True)
    period_end = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    template = relationship("ReportTemplate", back_populates="reports")
    organization = relationship("Organization")
    generator = relationship("User", foreign_keys=[generated_by])
    sections = relationship(
        "ReportSection",
        back_populates="report",
        order_by="ReportSection.order_index",
        cascade="all, delete-orphan",
    )


class ReportSection(Base):
    __tablename__ = "report_sections"

    id = Column(Integer, primary_key=True, autoincrement=True)
    report_id = Column(Integer, ForeignKey("reports.id"), nullable=False)
    title = Column(String, nullable=False)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)

    report = relationship("Report", back_populates="sections")
    metrics = relationship(
        "ReportMetric",
        back_populates="section",
        cascade="all, delete-orphan",
    )


class ReportMetric(Base):
    __tablename__ = "report_metrics"

    id = Column(Integer, primary_key=True, autoincrement=True)
    section_id = Column(Integer, ForeignKey("report_sections.id"), nullable=False)
    label = Column(String, nullable=False)
    value = Column(Float, nullable=True)
    value_text = Column(String, nullable=True)
    unit = Column(String, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    section = relationship("ReportSection", back_populates="metrics")
