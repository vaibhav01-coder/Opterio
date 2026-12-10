"""
create_tables.py
────────────────
One-off script: creates every SQLAlchemy table defined in app.models
against whatever DATABASE_URL is configured in .env.

Usage (from the project root):
    python create_tables.py

Safe to run multiple times — SQLAlchemy's create_all uses
"CREATE TABLE IF NOT EXISTS" semantics and will never drop or truncate
existing data.
"""

import app.models  # noqa: F401 — side-effect: registers every ORM model with Base
from app.database import Base, engine

if __name__ == "__main__":
    print(f"[create_tables] Connecting to: {engine.url!r}")
    print("[create_tables] Running Base.metadata.create_all() …")
    Base.metadata.create_all(bind=engine)
    print("[create_tables] ✓ All tables created (or already exist).")
