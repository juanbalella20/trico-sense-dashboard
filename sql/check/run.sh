#!/usr/bin/env bash
# Replays the TricoSense schema on a throwaway local Postgres, applies
# sql/dashboard.sql twice, then runs verify.sql and the Postgres adapter tests.
# Never touches an existing cluster. The TricoSense repo is only read.
# Usage: npm run test:sql   (TRICO_SENSE_DIR, PG_BIN and PG_PORT can be overridden)
set -euo pipefail
export PGOPTIONS="-c client_min_messages=warning"

HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
TRICO=$(cd "${TRICO_SENSE_DIR:-$ROOT/../trico-sense}" && pwd)
BIN=${PG_BIN:-$(pg_config --bindir)}
PORT=${PG_PORT:-54331}
TMP=$(mktemp -d)

cleanup() {
  "$BIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT

"$BIN/initdb" -D "$TMP/data" -U postgres -A trust >/dev/null
"$BIN/pg_ctl" -D "$TMP/data" -l "$TMP/log" -w \
  -o "-p $PORT -k $TMP -c listen_addresses=127.0.0.1" start >/dev/null

PSQL=("$BIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -X -q -v ON_ERROR_STOP=1)

"${PSQL[@]}" -f "$TRICO/bd/check/supabase-shim.sql"
# Columns of the real auth.users that the shim leaves out.
"${PSQL[@]}" -c "alter table auth.users add column created_at timestamptz default now(),
  add column last_sign_in_at timestamptz, add column email_confirmed_at timestamptz"
for f in "$TRICO/supabase/schema.sql" "$TRICO"/bd/2026-*.sql; do "${PSQL[@]}" -f "$f"; done
# Supabase's SQL Editor user is not a superuser: apply the script with equivalent rights.
"${PSQL[@]}" -c "create role editor login createrole bypassrls;
  grant create on database postgres to editor;
  grant usage on schema public, auth to editor;
  grant all on all tables in schema public, auth to editor"
for _ in 1 2; do "${PSQL[@]}" -U editor -f "$ROOT/sql/dashboard.sql"; done   # re-running must be safe
"${PSQL[@]}" -o /dev/null -f "$HERE/verify.sql"

cd "$ROOT"
TEST_DATABASE_URL="postgresql://dashboard_lectura@127.0.0.1:$PORT/postgres" npx vitest run src/infrastructure/postgres.test.ts
DATA_SOURCE=postgres DATABASE_URL="postgresql://dashboard_lectura@127.0.0.1:$PORT/postgres" node scripts/verificar-conexion.ts
echo "ALL SQL CHECKS PASSED"
