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
    if "course_id" not in columns:
        cur.execute(
            "ALTER TABLE modules ADD COLUMN course_id INTEGER REFERENCES courses(id)"
        )
        conn.commit()
        print("Added course_id to modules")
    else:
        print("course_id already exists on modules")

    print("modules columns:", column_names(cur, "modules"))
    conn.close()


if __name__ == "__main__":
    main()
