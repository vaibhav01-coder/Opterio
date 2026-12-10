import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "quiz_questions")
    if "lesson_id" not in columns:
        cur.execute(
            "ALTER TABLE quiz_questions ADD COLUMN lesson_id INTEGER REFERENCES lessons(id)"
        )
        conn.commit()
        print("✓ Added lesson_id to quiz_questions")
    else:
        print("lesson_id already exists on quiz_questions — skipping")

    print("quiz_questions columns:", column_names(cur, "quiz_questions"))
    conn.close()


if __name__ == "__main__":
    main()
