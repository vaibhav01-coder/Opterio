import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "chat_sessions")
    if "org_id" not in columns:
        cur.execute(
            "ALTER TABLE chat_sessions ADD COLUMN org_id INTEGER REFERENCES organizations(id)"
        )
        conn.commit()
        print("✓ Added org_id to chat_sessions")
    else:
        print("org_id already exists on chat_sessions — skipping")

    print("chat_sessions columns:", column_names(cur, "chat_sessions"))
    conn.close()


if __name__ == "__main__":
    main()
