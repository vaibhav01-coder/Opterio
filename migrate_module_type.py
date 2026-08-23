"""
migrate_module_type.py
───────────────────────
Adds module_type column to modules table on Supabase PostgreSQL if not present,
and defaults existing rows to 'training'.
"""

from app.database import engine
from sqlalchemy import text


def run_migration():
    print("[migrate_module_type] Connecting to database...")
    with engine.connect() as conn:
        print("[migrate_module_type] Ensuring ENUM type 'moduletype' exists...")
        conn.execute(
            text("""
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'moduletype') THEN 
                    CREATE TYPE moduletype AS ENUM ('training', 'simulation'); 
                END IF; 
            END $$;
        """)
        )

        print("[migrate_module_type] Adding 'module_type' column to 'modules' table...")
        conn.execute(
            text("""
            ALTER TABLE modules 
            ADD COLUMN IF NOT EXISTS module_type moduletype NOT NULL DEFAULT 'training';
        """)
        )

        conn.commit()
        print("[migrate_module_type] ✓ Migration completed successfully!")


if __name__ == "__main__":
    run_migration()
