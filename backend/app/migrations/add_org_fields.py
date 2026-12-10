import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "organizations")
    if "industry" not in columns:
        cur.execute("ALTER TABLE organizations ADD COLUMN industry VARCHAR(100)")
        conn.commit()
        print("Added industry to organizations")
    else:
        print("industry already exists on organizations")

    columns = column_names(cur, "organizations")
    if "plan" not in columns:
        cur.execute("ALTER TABLE organizations ADD COLUMN plan VARCHAR(20) DEFAULT 'free'")
        conn.commit()
        print("Added plan to organizations")
    else:
        print("plan already exists on organizations")

    columns = column_names(cur, "organizations")
    if "slug" not in columns:
        cur.execute("ALTER TABLE organizations ADD COLUMN slug VARCHAR(255)")
        conn.commit()
        print("Added slug to organizations")
    else:
        print("slug already exists on organizations")

    cur.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS ix_organizations_slug ON organizations(slug)"
    )
    conn.commit()
    print("Created ix_organizations_slug on organizations")

    print("organizations columns:", column_names(cur, "organizations"))
    conn.close()


if __name__ == "__main__":
    main()
