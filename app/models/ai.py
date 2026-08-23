import enum

from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

try:
    from pgvector.sqlalchemy import Vector

    embedding_type = Vector(1536)
except ImportError:
    embedding_type = Text

from app.database import Base
from app.models import utc_now


class KnowledgeSourceType(str, enum.Enum):
    training_content = "training_content"
    threat_intel = "threat_intel"
    manual_upload = "manual_upload"


class ChatMessageRole(str, enum.Enum):
    user = "user"
    assistant = "assistant"


class KnowledgeSource(Base):
    __tablename__ = "knowledge_sources"

    id = Column(Integer, primary_key=True, autoincrement=True)
    org_id = Column(Integer, nullable=True)
    module_id = Column(Integer, ForeignKey("modules.id"), nullable=True)
    source_type = Column(Enum(KnowledgeSourceType), nullable=False)
    title = Column(String, nullable=False)
    source_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    module = relationship("Module")
    chunks = relationship("KnowledgeChunk", back_populates="source")


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    started_at = Column(DateTime, default=utc_now)
    ended_at = Column(DateTime, nullable=True)

    user = relationship("User")
    organization = relationship("Organization")
    messages = relationship("ChatMessage", back_populates="session")


class KnowledgeChunk(Base):
    __tablename__ = "knowledge_chunks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(Integer, ForeignKey("knowledge_sources.id"), nullable=True)
    content = Column(Text, nullable=False)
    # SQLite: stored as JSON string via serialize_embedding()
    # Supabase migration: change embedding_type to Vector(1536) by installing
    # pgvector — the try/except at the top of this file handles the switch
    # automatically once `pip install pgvector` is run in the Supabase env.
    # ALTER TABLE knowledge_chunks ALTER COLUMN embedding TYPE vector(1536);
    embedding = Column(embedding_type, nullable=True)
    chunk_index = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)

    source = relationship("KnowledgeSource", back_populates="chunks")
    citations = relationship("MessageCitation", back_populates="chunk")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
    role = Column(Enum(ChatMessageRole), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    session = relationship("ChatSession", back_populates="messages")
    citations = relationship("MessageCitation", back_populates="message")


class MessageCitation(Base):
    __tablename__ = "message_citations"

    id = Column(Integer, primary_key=True, autoincrement=True)
    message_id = Column(Integer, ForeignKey("chat_messages.id"), nullable=False)
    chunk_id = Column(Integer, ForeignKey("knowledge_chunks.id"), nullable=False)
    relevance_score = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    message = relationship("ChatMessage", back_populates="citations")
    chunk = relationship("KnowledgeChunk", back_populates="citations")
