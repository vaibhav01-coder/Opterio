"""
migrate_data.py
───────────────────────────────────────────────────────────────────────────────
One-off script: migrates every row from the local SQLite database (auth.db)
into the Supabase Postgres database configured in DATABASE_URL (.env).

Tables are migrated in strict foreign-key dependency order so no INSERT ever
references a parent row that hasn't been written yet.

After each table's INSERT batch, the Postgres serial sequence is reset to
MAX(id) so future auto-incremented inserts don't collide.

Usage (from project root, with DATABASE_URL pointing at Supabase):
    python migrate_data.py

Safe to re-run: rows already present will cause per-row errors (caught &
reported), but won't corrupt data already inserted.
"""

import json
import sqlite3
import sys
from pathlib import Path

# ── 1. Bootstrap app.database (reads .env → Postgres engine) ────────────────
import app.models  # noqa: F401 – registers all ORM models with Base
from app.database import engine

# ── 1a. SQLAlchemy introspection imports (for boolean-column detection) ──────
from sqlalchemy import Boolean
from app.database import Base  # declarative Base that all models are registered on

# ── 2. Topological migration order (derived from FK analysis of all models) ──
#
# FK dependency graph (child → parents):
#   organizations               (no parents)
#   users                       → organizations
#   refresh_tokens              → users
#   password_reset_tokens       → users
#   scoring_models              (no parents)
#   scoring_runs                → scoring_models, organizations
#   user_behavior_snapshots     → scoring_runs, users, organizations
#   vulnerability_scores        → user_behavior_snapshots, users, organizations
#   raw_threat_data             (no parents)
#   threat_intel                → raw_threat_data
#   report_templates            → organizations
#   reports                     → report_templates, organizations, users
#   report_sections             → reports
#   report_metrics              → report_sections
#   courses                     → organizations
#   modules                     → courses, organizations
#   knowledge_sources           → modules
#   knowledge_chunks            → knowledge_sources
#   lessons                     → modules
#   content_blocks              → lessons
#   quiz_questions              → modules, lessons, content_blocks
#   quiz_answers                → quiz_questions
#   user_progress               → users, modules
#   user_lesson_progress        → users, lessons
#   user_quiz_attempts          → users, quiz_questions, quiz_answers
#   simulation_templates        → organizations
#   campaigns                   → organizations, simulation_templates, users
#   simulations                 → campaigns, simulation_templates, organizations
#   simulation_targets          → simulations, users
#   simulation_events           → simulation_targets
#   audit_logs                  → users
#   notifications               → users
#   email_logs                  → users
#   chat_sessions               → users, organizations
#   chat_messages               → chat_sessions
#   message_citations           → chat_messages, knowledge_chunks

MIGRATION_ORDER = [
    "organizations",
    "users",
    "refresh_tokens",
    "password_reset_tokens",
    "scoring_models",
    "scoring_runs",
    "user_behavior_snapshots",
    "vulnerability_scores",
    "raw_threat_data",
    "threat_intel",
    "report_templates",
    "reports",
    "report_sections",
    "report_metrics",
    "courses",
    "modules",
    "knowledge_sources",
    "knowledge_chunks",
    "lessons",
    "content_blocks",
    "quiz_questions",
    "quiz_answers",
    "user_progress",
    "user_lesson_progress",
    "user_quiz_attempts",
    "simulation_templates",
    "campaigns",
    "simulations",
    "simulation_targets",
    "simulation_events",
    "audit_logs",
    "notifications",
    "email_logs",
    "chat_sessions",
    "chat_messages",
    "message_citations",
]

SQLITE_PATH = Path(__file__).parent / "auth.db"


def _build_boolean_columns_map() -> dict[str, set[str]]:
    """
    Inspect every SQLAlchemy model registered with Base and return a mapping
    of table_name → {column_name, …} for all columns whose type is Boolean.

    This is called once at startup and the result is passed into migrate_table
    so the value-coercion logic stays generic — no hard-coded column names.
    """
    bool_cols: dict[str, set[str]] = {}
    for table_name, table_obj in Base.metadata.tables.items():
        cols = {
            col.name
            for col in table_obj.columns
            if isinstance(col.type, Boolean)
        }
        if cols:
            bool_cols[table_name] = cols
    return bool_cols


def get_sqlite_tables(sqlite_conn: sqlite3.Connection) -> set[str]:
    """Return the set of table names that exist in the SQLite file."""
    cur = sqlite_conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )
    return {row[0] for row in cur.fetchall()}


def migrate_table(
    table: str,
    sqlite_conn: sqlite3.Connection,
    pg_conn,
    boolean_columns: set[str] | None = None,
) -> dict:
    """
    Migrate one table. Returns a result dict with keys:
        found, inserted, skipped, errors, error_detail

    boolean_columns: set of column names in this table that are typed Boolean
        in the Postgres schema.  SQLite stores these as 0/1 integers which
        Postgres rejects — we convert them to proper Python bool (or None).
    """
    result = {"table": table, "found": 0, "inserted": 0, "skipped": 0, "errors": 0, "error_detail": []}
    bool_cols = boolean_columns or set()

    # ── Read all rows from SQLite ────────────────────────────────────────────
    sqlite_conn.row_factory = sqlite3.Row
    cur = sqlite_conn.execute(f'SELECT * FROM "{table}"')  # noqa: S608
    rows = cur.fetchall()
    result["found"] = len(rows)

    if not rows:
        print(f"  [{table}] 0 rows — skipping.")
        return result

    # Derive column names from the first row
    columns = rows[0].keys()
    col_list = ", ".join(f'"{c}"' for c in columns)
    placeholders = ", ".join(["%s"] * len(columns))
    insert_sql = (
        f'INSERT INTO "{table}" ({col_list}) VALUES ({placeholders})'
        " ON CONFLICT (id) DO NOTHING"
    )

    # ── Insert each row into Postgres ────────────────────────────────────────
    for row in rows:
        values = []
        for col in columns:
            val = row[col]
            if col in bool_cols:
                # SQLite stores booleans as integers (0/1) or NULL.
                # Postgres boolean columns reject raw integers, so we coerce
                # explicitly: None → None (NULL), 0 → False, anything else → True.
                val = None if val is None else bool(val)
            values.append(val)

        try:
            with pg_conn.cursor() as cur_pg:
                cur_pg.execute(insert_sql, values)
                inserted = cur_pg.rowcount  # 1 = new row, 0 = conflict skipped
            pg_conn.commit()
            if inserted:
                result["inserted"] += 1
            else:
                result["skipped"] += 1
        except Exception as exc:  # noqa: BLE001
            pg_conn.rollback()
            result["errors"] += 1
            short = str(exc).split("\n")[0][:200]
            result["error_detail"].append(short)

    # ── Reset Postgres sequence to avoid future PK collisions ────────────────
    if "id" in columns:
        try:
            with pg_conn.cursor() as cur_pg:
                cur_pg.execute(
                    f"""
                    SELECT setval(
                        pg_get_serial_sequence('{table}', 'id'),
                        COALESCE((SELECT MAX(id) FROM "{table}"), 1)
                    )
                    """
                )
            pg_conn.commit()
        except Exception as exc:  # noqa: BLE001
            pg_conn.rollback()
            # Non-fatal: sequence reset failure won't break existing data
            result["error_detail"].append(f"[sequence reset failed] {str(exc)[:150]}")

    return result


def main() -> None:
    if not SQLITE_PATH.exists():
        print(f"ERROR: SQLite file not found at {SQLITE_PATH}", file=sys.stderr)
        sys.exit(1)

    print(f"Source  : {SQLITE_PATH}")
    print(f"Target  : {engine.url!r}")
    print("─" * 70)

    # ── Build boolean-column map from SQLAlchemy models ──────────────────────
    bool_map = _build_boolean_columns_map()
    total_bool_cols = sum(len(v) for v in bool_map.values())
    print(f"Boolean columns detected : {total_bool_cols} across {len(bool_map)} table(s)")
    print("─" * 70)

    # ── Open connections ─────────────────────────────────────────────────────
    sqlite_conn = sqlite3.connect(str(SQLITE_PATH))
    sqlite_conn.row_factory = sqlite3.Row

    # Use a raw psycopg2 connection for explicit transaction control
    pg_conn = engine.raw_connection()

    sqlite_tables = get_sqlite_tables(sqlite_conn)
    print(f"SQLite tables found : {len(sqlite_tables)}")
    print(f"Tables to migrate   : {len(MIGRATION_ORDER)}")
    print("─" * 70)

    # ── Pre-migration cleanup: remove permanently-invalid refresh_tokens ──────
    # Rows where token_hash IS NULL are leftover pre-hashing tokens that can
    # never be validated again.  Delete them from the source SQLite file so
    # they don't pollute auth.db and aren't attempted during migration.
    if "refresh_tokens" in sqlite_tables:
        cur_del = sqlite_conn.execute(
            "DELETE FROM refresh_tokens WHERE token_hash IS NULL"
        )
        sqlite_conn.commit()
        deleted_invalid = cur_del.rowcount
        if deleted_invalid:
            print(f"  [refresh_tokens] pruned {deleted_invalid} NULL-token_hash row(s) from SQLite source.")
        else:
            print("  [refresh_tokens] no NULL-token_hash rows found — nothing to prune.")
        print("─" * 70)

    results = []

    for table in MIGRATION_ORDER:
        if table not in sqlite_tables:
            print(f"  [{table}] ⚠  not in SQLite — skipping.")
            results.append({"table": table, "found": 0, "inserted": 0, "skipped": 1, "errors": 0, "error_detail": []})
            continue

        print(f"  [{table}] migrating …", end=" ", flush=True)
        res = migrate_table(table, sqlite_conn, pg_conn, boolean_columns=bool_map.get(table, set()))
        results.append(res)

        status = "✓" if res["errors"] == 0 else f"⚠  {res['errors']} row errors"
        print(f"{res['inserted']}/{res['found']} rows inserted — {status}")

    sqlite_conn.close()
    pg_conn.close()

    # ── Final summary ─────────────────────────────────────────────────────────
    print("\n" + "═" * 70)
    print(f"{'TABLE':<35} {'FOUND':>6} {'OK':>6} {'ERR':>6}")
    print("─" * 70)
    total_found = total_ok = total_err = 0
    for r in results:
        found = r["found"]
        ok    = r["inserted"]
        err   = r["errors"]
        total_found += found
        total_ok    += ok
        total_err   += err
        flag = "" if err == 0 else "  ⚠"
        print(f"{r['table']:<35} {found:>6} {ok:>6} {err:>6}{flag}")
        for detail in r["error_detail"][:3]:   # show at most 3 per table
            print(f"    ↳ {detail}")

    print("═" * 70)
    print(f"{'TOTAL':<35} {total_found:>6} {total_ok:>6} {total_err:>6}")
    print()
    if total_err == 0:
        print("✓ Migration complete — no errors.")
    else:
        print(f"⚠  Migration complete with {total_err} row-level error(s). Review details above.")


if __name__ == "__main__":
    main()
