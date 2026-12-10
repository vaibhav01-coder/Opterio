import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "simulations")
    if "campaign_id" not in columns:
        cur.execute(
            "ALTER TABLE simulations ADD COLUMN campaign_id INTEGER REFERENCES campaigns(id)"
        )
        conn.commit()
        print("Added campaign_id to simulations")
    else:
        print("campaign_id already exists on simulations")

    print("simulations columns:", column_names(cur, "simulations"))
    conn.close()


if __name__ == "__main__":
    main()
