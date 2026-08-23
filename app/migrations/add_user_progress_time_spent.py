import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "user_progress")
    if "time_spent_seconds" not in columns:
        cur.execute(
            "ALTER TABLE user_progress ADD COLUMN time_spent_seconds INTEGER DEFAULT 0"
        )
        conn.commit()
        print("Added time_spent_seconds to user_progress")
    else:
        print("time_spent_seconds already exists on user_progress")

    print("user_progress columns:", column_names(cur, "user_progress"))
    conn.close()


if __name__ == "__main__":
    main()
