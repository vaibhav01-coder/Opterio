from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

try:
    from pgvector.sqlalchemy import Vector

    embedding_type = Vector(1536)
except ImportError:
    embedding_type = Text

from app.database import Base
from app.models import utc_now


class RawThreatData(Base):
    __tablename__ = "raw_threat_data"

    id = Column(Integer, primary_key=True, autoincrement=True)
    source = Column(String, nullable=False)
    raw_payload = Column(JSON, nullable=False)
    url_hash = Column(String, unique=True, nullable=False)
    fetched_at = Column(DateTime, default=utc_now)

    threats = relationship("ThreatIntel", back_populates="raw_data")


class ThreatIntel(Base):
    __tablename__ = "threat_intel"

    id = Column(Integer, primary_key=True, autoincrement=True)
    raw_data_id = Column(Integer, ForeignKey("raw_threat_data.id"), nullable=False)
    threat_type = Column(String, nullable=False)
    severity = Column(Integer, nullable=False)
    summary = Column(Text, nullable=False)
    tags = Column(String, nullable=True)
    # SQLite: stored as JSON string via serialize_embedding()
    # Supabase migration: change embedding_type to Vector(1536) by installing
    # pgvector — the try/except at the top of this file handles the switch
    # automatically once `pip install pgvector` is run in the Supabase env.
    # ALTER TABLE threat_intel ALTER COLUMN embedding TYPE vector(1536);
    embedding = Column(embedding_type, nullable=True)
    processed_at = Column(DateTime, default=utc_now)

    raw_data = relationship("RawThreatData", back_populates="threats")
