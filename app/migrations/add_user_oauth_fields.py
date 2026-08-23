import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "users")
    if "full_name" not in columns:
        cur.execute("ALTER TABLE users ADD COLUMN full_name VARCHAR(255)")
        conn.commit()
        print("Added full_name to users")
    else:
        print("full_name already exists on users")

    columns = column_names(cur, "users")
    if "provider" not in columns:
        cur.execute("ALTER TABLE users ADD COLUMN provider VARCHAR(20)")
        conn.commit()
        print("Added provider to users")
    else:
        print("provider already exists on users")

    columns = column_names(cur, "users")
    if "provider_id" not in columns:
        cur.execute("ALTER TABLE users ADD COLUMN provider_id VARCHAR(255)")
        conn.commit()
        print("Added provider_id to users")
    else:
        print("provider_id already exists on users")

    print("users columns:", column_names(cur, "users"))
    conn.close()


if __name__ == "__main__":
    main()
