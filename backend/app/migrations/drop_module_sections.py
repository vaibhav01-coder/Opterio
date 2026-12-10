import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def list_tables(cursor: sqlite3.Cursor) -> list[str]:
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    return [row[0] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    before = list_tables(cur)
    if "module_sections" not in before:
        print("module_sections table does not exist — nothing to drop")
    else:
        cur.execute("DROP TABLE IF EXISTS module_sections")
        conn.commit()
        print("✓ Dropped module_sections table")

    print("Remaining tables:", list_tables(cur))
    conn.close()


if __name__ == "__main__":
    main()
