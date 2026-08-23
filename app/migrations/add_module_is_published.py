import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "modules")
    if "is_published" not in columns:
        cur.execute(
            "ALTER TABLE modules ADD COLUMN is_published BOOLEAN DEFAULT 0"
        )
        conn.commit()
        print("✓ Added is_published to modules")
    else:
        print("is_published already exists on modules — skipping")

    print("modules columns:", column_names(cur, "modules"))
    conn.close()


if __name__ == "__main__":
    main()
