"""
Migration note: embedding columns (TEXT → vector(1536))

This file is informational only — run it to print the full Supabase
migration checklist to stdout.
"""


NOTE = """
╔══════════════════════════════════════════════════════════════════════════════╗
║          Opterio — Embedding Column Migration: SQLite → Supabase            ║
╚══════════════════════════════════════════════════════════════════════════════╝

CURRENT STATE (SQLite / development)
  knowledge_chunks.embedding  →  TEXT  (JSON-serialised list[float])
  threat_intel.embedding      →  TEXT  (JSON-serialised list[float])

  Embeddings are written with serialize_embedding() and read back with
  deserialize_embedding() from app/utils/embedding_utils.py.
  The models already contain a try/except block that selects Vector(1536)
  when pgvector is importable, and falls back to Text otherwise.

──────────────────────────────────────────────────────────────────────────────

MIGRATION STEPS (Supabase / PostgreSQL + pgvector)

1. Install the pgvector PostgreSQL extension:

       CREATE EXTENSION IF NOT EXISTS vector;

2. Convert the TEXT columns to vector(1536):

       ALTER TABLE knowledge_chunks
           ALTER COLUMN embedding TYPE vector(1536)
           USING embedding::vector(1536);

       ALTER TABLE threat_intel
           ALTER COLUMN embedding TYPE vector(1536)
           USING embedding::vector(1536);

   NOTE: The USING clause re-casts the stored JSON strings to pgvector's
   native format.  Rows with NULL embeddings are unaffected.

3. Create HNSW approximate-nearest-neighbour indexes for fast cosine search:

       CREATE INDEX ON knowledge_chunks
           USING hnsw (embedding vector_cosine_ops);

       CREATE INDEX ON threat_intel
           USING hnsw (embedding vector_cosine_ops);

4. Install the Python client package in the Supabase environment:

       pip install pgvector

   Once installed, the try/except in app/models/ai.py and
   app/models/threat_intel.py will automatically pick up Vector(1536)
   — no model code changes required.

5. Remove serialize_embedding / deserialize_embedding calls from any
   service code that writes embeddings, since SQLAlchemy + pgvector
   accepts raw list[float] directly.

──────────────────────────────────────────────────────────────────────────────

ROLLBACK

       ALTER TABLE knowledge_chunks ALTER COLUMN embedding TYPE TEXT;
       ALTER TABLE threat_intel     ALTER COLUMN embedding TYPE TEXT;

       DROP EXTENSION vector CASCADE;  -- only if no other tables use it

──────────────────────────────────────────────────────────────────────────────
"""


def main() -> None:
    print(NOTE)


if __name__ == "__main__":
    main()
