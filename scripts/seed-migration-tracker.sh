#!/bin/bash
# One-time bootstrap: seed drizzle.__drizzle_migrations with the hashes of
# every existing migration file so `drizzle-kit migrate` becomes a no-op
# until a NEW migration is added.
#
# When to run:
#   - On a database whose schema already matches shared/schema.ts (e.g., a
#     production DB that was previously kept in sync via `db:push --force`)
#     but has no rows in drizzle.__drizzle_migrations.
#   - On any environment where you see drizzle-kit migrate fail with
#     "relation already exists" because the migration is trying to apply
#     SQL that's already been applied via push.
#
# Safe to re-run: uses ON CONFLICT DO NOTHING.
#
# Requires: DATABASE_URL env var, psql in PATH.

set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "[seed-migrations] ❌ DATABASE_URL is not set" >&2
  exit 1
fi

MIGRATIONS_DIR="$(dirname "$0")/../migrations"
JOURNAL="$MIGRATIONS_DIR/meta/_journal.json"

if [ ! -f "$JOURNAL" ]; then
  echo "[seed-migrations] ❌ $JOURNAL not found" >&2
  exit 1
fi

echo "[seed-migrations] Ensuring drizzle.__drizzle_migrations exists..."
psql "$DATABASE_URL" -c "
  CREATE SCHEMA IF NOT EXISTS drizzle;
  CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
    id SERIAL PRIMARY KEY,
    hash text NOT NULL,
    created_at bigint
  );
" >/dev/null

# Build a unique constraint on hash so re-runs are safe.
psql "$DATABASE_URL" -c "
  DO \$\$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'drizzle_migrations_hash_unique'
    ) THEN
      ALTER TABLE drizzle.__drizzle_migrations
        ADD CONSTRAINT drizzle_migrations_hash_unique UNIQUE (hash);
    END IF;
  END \$\$;
" >/dev/null

echo "[seed-migrations] Reading $JOURNAL ..."
node -e "
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const journal = JSON.parse(fs.readFileSync('$JOURNAL', 'utf8'));
const dir = '$MIGRATIONS_DIR';
for (const e of journal.entries) {
  const sqlPath = path.join(dir, e.tag + '.sql');
  const content = fs.readFileSync(sqlPath);
  const hash = crypto.createHash('sha256').update(content).digest('hex');
  console.log(JSON.stringify({ hash, when: e.when, tag: e.tag }));
}
" | while read -r line; do
  HASH=$(echo "$line" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).hash))')
  WHEN=$(echo "$line" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).when))')
  TAG=$(echo "$line" | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>console.log(JSON.parse(d).tag))')
  echo "[seed-migrations] Seeding $TAG (hash=${HASH:0:16}…)"
  psql "$DATABASE_URL" -c "
    INSERT INTO drizzle.__drizzle_migrations (hash, created_at)
    VALUES ('$HASH', $WHEN)
    ON CONFLICT (hash) DO NOTHING;
  " >/dev/null
done

echo "[seed-migrations] Done. Final state:"
psql "$DATABASE_URL" -c "SELECT id, substring(hash, 1, 16) AS hash_prefix, created_at FROM drizzle.__drizzle_migrations ORDER BY id;"
