import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def sqlite_version(cursor: sqlite3.Cursor) -> tuple[int, int, int]:
    cursor.execute("SELECT sqlite_version()")
    parts = cursor.fetchone()[0].split(".")
    return tuple(int(p) for p in parts)  # type: ignore[return-value]


def drop_columns_via_recreate(
    conn: sqlite3.Connection,
    cur: sqlite3.Cursor,
    columns_to_drop: list[str],
) -> None:
    """Recreate knowledge_chunks without the unwanted columns.

    Used when SQLite < 3.35.0 which doesn't support ALTER TABLE … DROP COLUMN.
    """
    cur.execute("PRAGMA table_info(knowledge_chunks)")
    all_cols = cur.fetchall()
    # row: (cid, name, type, notnull, dflt_value, pk)
    keep = [row for row in all_cols if row[1] not in columns_to_drop]

    col_defs = []
    for row in keep:
        cid, name, col_type, notnull, dflt, pk = row
        defn = f"{name} {col_type}"
        if pk:
            defn += " PRIMARY KEY AUTOINCREMENT"
        if notnull and not pk:
            defn += " NOT NULL"
        if dflt is not None and not pk:
            defn += f" DEFAULT {dflt}"
        col_defs.append(defn)

    col_names = ", ".join(row[1] for row in keep)
    create_sql = (
        "CREATE TABLE knowledge_chunks_new (\n    "
        + ",\n    ".join(col_defs)
        + "\n)"
    )

    cur.execute("PRAGMA foreign_keys = OFF")
    cur.execute("DROP TABLE IF EXISTS knowledge_chunks_new")
    cur.execute(create_sql)
    cur.execute(
        f"INSERT INTO knowledge_chunks_new ({col_names}) "
        f"SELECT {col_names} FROM knowledge_chunks"
    )
    cur.execute("DROP TABLE knowledge_chunks")
    cur.execute("ALTER TABLE knowledge_chunks_new RENAME TO knowledge_chunks")
    conn.commit()
    cur.execute("PRAGMA foreign_keys = ON")


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    existing = column_names(cur, "knowledge_chunks")
    to_drop = [c for c in ("module_id", "org_id", "source") if c in existing]

    if not to_drop:
        print("knowledge_chunks already clean — nothing to drop")
        print("knowledge_chunks columns:", existing)
        conn.close()
        return

    print(f"Columns to drop: {to_drop}")

    ver = sqlite_version(cur)
    print(f"SQLite version: {'.'.join(str(v) for v in ver)}")

    if ver >= (3, 35, 0):
        # ALTER TABLE … DROP COLUMN is supported
        for col in to_drop:
            cur.execute(f"ALTER TABLE knowledge_chunks DROP COLUMN {col}")
            print(f"✓ Dropped column: {col}")
        conn.commit()
    else:
        print(
            "SQLite < 3.35.0 — DROP COLUMN not supported. "
            "Recreating table without unwanted columns …"
        )
        drop_columns_via_recreate(conn, cur, to_drop)
        print(f"✓ Recreated knowledge_chunks without: {to_drop}")

    print("knowledge_chunks columns:", column_names(cur, "knowledge_chunks"))
    conn.close()


if __name__ == "__main__":
    main()
