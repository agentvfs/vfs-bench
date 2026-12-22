Container files:

- /workspace/fixtures/old_schema.sql — current (legacy) database schema
- /workspace/fixtures/new_schema.sql — target schema
- /workspace/fixtures/test_data.db — SQLite database with legacy data

Write /workspace/migrate_data.py that transforms test_data.db from the old
schema to the new schema. The migrated database must match the new schema
exactly and preserve all data correctly. Handle any data quality issues
appropriately to satisfy the new schema constraints.
