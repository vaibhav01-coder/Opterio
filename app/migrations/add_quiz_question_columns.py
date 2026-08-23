import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    existing = column_names(cur, "quiz_questions")
    print(f"quiz_questions columns before migration: {existing}")

    additions = [
        ("lesson_id", "INTEGER REFERENCES lessons(id)"),
        ("content_block_id", "INTEGER REFERENCES content_blocks(id)"),
        ("is_published", "BOOLEAN DEFAULT 0"),
    ]

    added = []
    for col, definition in additions:
        if col not in existing:
            cur.execute(f"ALTER TABLE quiz_questions ADD COLUMN {col} {definition}")
            added.append(col)
            print(f"✓ Added column: {col}")
        else:
            print(f"  {col} already exists — skipping")

    if added:
        conn.commit()

    print(f"quiz_questions columns after migration: {column_names(cur, 'quiz_questions')}")
    conn.close()


if __name__ == "__main__":
    main()
