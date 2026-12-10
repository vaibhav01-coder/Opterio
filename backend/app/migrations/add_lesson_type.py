import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "lessons")
    if "lesson_type" not in columns:
        cur.execute(
            "ALTER TABLE lessons ADD COLUMN lesson_type VARCHAR(20) DEFAULT 'reading'"
        )
        conn.commit()
        print("Added lesson_type to lessons")
    else:
        print("lesson_type already exists on lessons")

    print("lessons columns:", column_names(cur, "lessons"))
    conn.close()


if __name__ == "__main__":
    main()
