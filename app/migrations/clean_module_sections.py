import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "module_sections")
    if "content" not in columns:
        print("module_sections is already structural only")
        print("module_sections columns:", columns)
        conn.close()
        return

    cur.execute("PRAGMA foreign_keys = OFF")
    cur.execute("DROP TABLE IF EXISTS module_sections_new")
    cur.execute(
        """
        CREATE TABLE module_sections_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            module_id INTEGER NOT NULL,
            title VARCHAR NOT NULL,
            order_index INTEGER NOT NULL DEFAULT 0,
            created_at DATETIME,
            FOREIGN KEY(module_id) REFERENCES modules(id)
        )
        """
    )
    cur.execute(
        """
        INSERT INTO module_sections_new (id, module_id, title, order_index, created_at)
        SELECT id, module_id, title, order_index, created_at
        FROM module_sections
        """
    )
    cur.execute("DROP TABLE module_sections")
    cur.execute("ALTER TABLE module_sections_new RENAME TO module_sections")
    conn.commit()
    cur.execute("PRAGMA foreign_keys = ON")

    print("module_sections columns:", column_names(cur, "module_sections"))
    conn.close()


if __name__ == "__main__":
    main()
