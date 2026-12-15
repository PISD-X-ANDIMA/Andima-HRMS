#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
for tool in initdb pg_ctl psql createdb; do
  command -v "$tool" >/dev/null || { echo "Missing PostgreSQL binary: $tool" >&2; exit 1; }
done
unset PGDATABASE PGSERVICE PGSERVICEFILE PGHOSTADDR PGOPTIONS PGPASSWORD DATABASE_URL
export PGHOST PGPORT=58666 PGUSER=d4_local_test PGDATABASE=d4_migration_test
PGHOST=$(mktemp -d /tmp/d4-test.XXXXXXXX)
cleanup() {
  if [[ -f "$PGHOST/data/postmaster.pid" ]]; then
    pg_ctl -D "$PGHOST/data" -m fast -w stop >/dev/null || return 1
  fi
  rm -rf -- "$PGHOST"
}
trap cleanup EXIT
initdb -U "$PGUSER" -D "$PGHOST/data" --locale=C -E UTF8 --auth-local=trust --auth-host=reject >/dev/null
pg_ctl -D "$PGHOST/data" -l "$PGHOST/server.log" -o "-k $PGHOST -p $PGPORT -c listen_addresses=''" -w start >/dev/null
createdb "$PGDATABASE"
sql() { psql -Xq -v ON_ERROR_STOP=1 "$@"; }
sql -Atc "select version()"
for file in database/schema/{01,03,04,05,08,09,10}_*.sql; do sql -f "$file"; done
sql -f database/schema/12_d4_tables.sql
if sql -f database/schema/13_d4_rules_views.sql 2>"$PGHOST/prerequisite.log"; then
  echo 'Unexpected success without B2 and D1' >&2
  exit 1
fi
grep -q 'b2_register' "$PGHOST/prerequisite.log"
test "$(sql -Atc "select to_regclass('public.d4_kpi_catalog_rows') is null")" = t
echo 'PASS missing prerequisites leave no partial views'
sql -f scripts/d4/shared-fixtures.sql
apply_d4() {
  sql -f database/schema/12_d4_tables.sql
  sql -f database/schema/13_d4_rules_views.sql
}
apply_d4
node_modules/.bin/tsc lib/db/d4-rules.ts --target es2020 --module commonjs --outDir "$PGHOST" --skipLibCheck
node scripts/d4/check-migration.mjs
apply_d4
node scripts/d4/check-migration.mjs --verify
