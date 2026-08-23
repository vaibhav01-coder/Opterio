import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def drop_token_indexes(cursor: sqlite3.Cursor) -> None:
    cursor.execute("PRAGMA index_list(refresh_tokens)")
    indexes = cursor.fetchall()

    for index in indexes:
        index_name = index[1]
        cursor.execute(f"PRAGMA index_info({index_name})")
        index_columns = [row[2] for row in cursor.fetchall()]
        if "token" in index_columns:
            cursor.execute(f"DROP INDEX IF EXISTS {index_name}")
            print(f"Dropped token index {index_name}")


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "refresh_tokens")
    if "token_hash" not in columns:
        cur.execute("ALTER TABLE refresh_tokens ADD COLUMN token_hash VARCHAR(255)")
        conn.commit()
        print("Added token_hash to refresh_tokens")
    else:
        print("token_hash already exists on refresh_tokens")

    print("Existing tokens will be invalidated; users will need to log in again.")

    columns = column_names(cur, "refresh_tokens")
    if "token" in columns:
        try:
            drop_token_indexes(cur)
            cur.execute("ALTER TABLE refresh_tokens DROP COLUMN token")
            conn.commit()
            print("Dropped token from refresh_tokens")
        except sqlite3.OperationalError as exc:
            print(
                "Could not drop token column; leave it unused and remove it during "
                f"the Postgres/Supabase migration later. SQLite error: {exc}"
            )
    else:
        print("token column already removed from refresh_tokens")

    print("refresh_tokens columns:", column_names(cur, "refresh_tokens"))
    conn.close()


if __name__ == "__main__":
    main()
