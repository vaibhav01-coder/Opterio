"""
Embedding utilities for Opterio's vector search layer.

Current storage (SQLite / testing):
    Embeddings are serialised as JSON strings via serialize_embedding()
    and stored in TEXT columns.

Future storage (Supabase / PostgreSQL + pgvector):
    The TEXT columns will be migrated to vector(1536).
    serialize_embedding / deserialize_embedding will no longer be needed
    for persistence — SQLAlchemy will pass raw list[float] directly to
    pgvector.  The cosine_similarity and search_similar_chunks helpers
    remain useful for in-process re-ranking when pgvector is unavailable.
"""

import json
import math


# ---------------------------------------------------------------------------
# Serialisation helpers (SQLite TEXT ↔ list[float])
# ---------------------------------------------------------------------------


def serialize_embedding(vector: list[float]) -> str:
    """Convert a list of floats to a JSON string for SQLite TEXT storage.

    Example:
        >>> serialize_embedding([0.1, 0.2, 0.3])
        '[0.1, 0.2, 0.3]'
    """
    return json.dumps(vector)


def deserialize_embedding(text: str) -> list[float]:
    """Convert a JSON string back to a list of floats.

    Example:
        >>> deserialize_embedding('[0.1, 0.2, 0.3]')
        [0.1, 0.2, 0.3]
    """
    return json.loads(text)


# ---------------------------------------------------------------------------
# Similarity computation
# ---------------------------------------------------------------------------


def cosine_similarity(vec1: list[float], vec2: list[float]) -> float:
    """Compute the cosine similarity between two vectors.

    Returns a float in [0.0, 1.0] (or [-1.0, 1.0] for general vectors).
    Returns 0.0 if either vector has zero magnitude to avoid division by zero.

    Uses only the Python standard library (math module).
    """
    if len(vec1) != len(vec2):
        raise ValueError(
            f"Vector dimension mismatch: {len(vec1)} vs {len(vec2)}"
        )

    dot_product = sum(a * b for a, b in zip(vec1, vec2))
    magnitude1 = math.sqrt(sum(a * a for a in vec1))
    magnitude2 = math.sqrt(sum(b * b for b in vec2))

    if magnitude1 == 0.0 or magnitude2 == 0.0:
        return 0.0

    return dot_product / (magnitude1 * magnitude2)


# ---------------------------------------------------------------------------
# Top-K similarity search
# ---------------------------------------------------------------------------


def search_similar_chunks(
    query_embedding: list[float],
    chunks: list[dict],
    top_k: int = 5,
) -> list[dict]:
    """Return the top_k most similar chunks ranked by cosine similarity.

    Args:
        query_embedding: The embedding vector for the search query.
        chunks:          A list of dicts, each containing at minimum an
                         'embedding' key whose value is either:
                           • a JSON string  (SQLite / TEXT column), or
                           • a list[float]  (pgvector / already deserialised).
        top_k:           Maximum number of results to return.

    Returns:
        A list of chunk dicts sorted by descending similarity, each
        enriched with a 'similarity' key (float).

    Example chunk dict::

        {
            "id": 42,
            "content": "Phishing emails often ...",
            "embedding": "[0.12, -0.04, ...]",  # TEXT from SQLite
        }
    """
    scored: list[tuple[float, dict]] = []

    for chunk in chunks:
        raw_embedding = chunk.get("embedding")
        if raw_embedding is None:
            continue

        # Support both TEXT (SQLite) and list[float] (pgvector / in-memory)
        if isinstance(raw_embedding, str):
            chunk_vector = deserialize_embedding(raw_embedding)
        else:
            chunk_vector = list(raw_embedding)

        score = cosine_similarity(query_embedding, chunk_vector)
        enriched = {**chunk, "similarity": score}
        scored.append((score, enriched))

    scored.sort(key=lambda t: t[0], reverse=True)
    return [item for _, item in scored[:top_k]]
