import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "campaigns")
    if "template_id" not in columns:
        cur.execute(
            "ALTER TABLE campaigns ADD COLUMN template_id INTEGER REFERENCES simulation_templates(id)"
        )
        conn.commit()
        print("Added template_id to campaigns")
    else:
        print("template_id already exists on campaigns")

    print("campaigns columns:", column_names(cur, "campaigns"))
    conn.close()


if __name__ == "__main__":
    main()
