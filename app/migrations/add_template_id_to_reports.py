"""Migration: add template_id column to the reports table.

Schema drift detected:
  - The `reports` table was created without the `template_id` FK column.
  - The SQLAlchemy model (app/models/reports.py) already declares it.
  - There is also a `data` (JSON) column in the DB that the model does not
    declare — this migration leaves that column in place (harmless).

Run with:
    python -m app.migrations.add_template_id_to_reports
"""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[2] / "auth.db"


def column_exists(cursor: sqlite3.Cursor, table: str, column: str) -> bool:
    cursor.execute(f"PRAGMA table_info({table})")
    return any(row[1] == column for row in cursor.fetchall())


def main() -> None:
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    print("=== Migration: add_template_id_to_reports ===")
    print(f"DB: {DB_PATH}")

    # ── reports.template_id ────────────────────────────────────────────────
    if column_exists(cur, "reports", "template_id"):
        print("✓ reports.template_id already exists — skipping")
    else:
        cur.execute(
            "ALTER TABLE reports ADD COLUMN template_id INTEGER "
            "REFERENCES report_templates(id)"
        )
        conn.commit()
        print("✓ Added reports.template_id")

    # ── Verify final schema ────────────────────────────────────────────────
    cur.execute("PRAGMA table_info(reports)")
    cols = [(row[1], row[2]) for row in cur.fetchall()]
    print("\nFinal reports columns:")
    for name, typ in cols:
        print(f"  {name:25s}  {typ}")

    conn.close()
    print("\nMigration complete.")


if __name__ == "__main__":
    main()
