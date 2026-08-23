import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_names(cursor: sqlite3.Cursor, table_name: str) -> list[str]:
    cursor.execute(f"PRAGMA table_info({table_name})")
    return [row[1] for row in cursor.fetchall()]


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    columns = column_names(cur, "password_reset_tokens")
    if "token_hash" in columns:
        print("token_hash already exists on password_reset_tokens — skipping")
        print("password_reset_tokens columns:", columns)
        conn.close()
        return

    print("Recreating password_reset_tokens with token_hash column …")

    # SQLite cannot rename columns on older versions, so we recreate the table.
    # Step 1: create the new table with token_hash in place of token
    cur.execute(
        """
        CREATE TABLE password_reset_tokens_new (
            id          INTEGER  PRIMARY KEY AUTOINCREMENT,
            token_hash  VARCHAR(255) NOT NULL,
            user_id     INTEGER  NOT NULL REFERENCES users(id),
            expires_at  DATETIME NOT NULL,
            is_used     BOOLEAN  DEFAULT 0,
            created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    # Step 2: copy existing rows — the old 'token' value becomes token_hash.
    # Existing plain-text tokens are thereby invalidated automatically since
    # the application will now hash tokens before lookup.
    cur.execute(
        """
        INSERT INTO password_reset_tokens_new
            (id, token_hash, user_id, expires_at, is_used, created_at)
        SELECT  id, token, user_id, expires_at, is_used, created_at
        FROM    password_reset_tokens
        """
    )

    # Step 3: drop the old table
    cur.execute("DROP TABLE password_reset_tokens")

    # Step 4: rename the new table
    cur.execute(
        "ALTER TABLE password_reset_tokens_new RENAME TO password_reset_tokens"
    )

    conn.commit()
    print("✓ password_reset_tokens recreated with token_hash column")
    print("  NOTE: existing reset tokens have been invalidated. Users must")
    print("  request a new password-reset link.")

    print("password_reset_tokens columns:", column_names(cur, "password_reset_tokens"))
    conn.close()


if __name__ == "__main__":
    main()
