#!/usr/bin/env bash
set -euo pipefail

DUMP_FILE="${1:?Usage: $0 <fichier.dump>}"
CONTAINER="${CONTAINER:-quikorder-db}"
DB_USER="${DB_USER:-quikorder}"
TEMP_DB="${TEMP_DB:-quickorder_restore_check}"

docker cp "$DUMP_FILE" "$CONTAINER:/tmp/quickorder_restore.dump"
cleanup() {
  docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $TEMP_DB;" >/dev/null 2>&1 || true
  docker exec "$CONTAINER" rm -f /tmp/quickorder_restore.dump >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $TEMP_DB;"
docker exec "$CONTAINER" psql -U "$DB_USER" -d postgres -c "CREATE DATABASE $TEMP_DB;"
docker exec "$CONTAINER" pg_restore -U "$DB_USER" -d "$TEMP_DB" --no-owner --exit-on-error /tmp/quickorder_restore.dump

docker exec "$CONTAINER" psql -U "$DB_USER" -d "$TEMP_DB" -c \
  "SELECT table_name, (xpath('/row/cnt/text()', query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')))[1]::text::int AS row_count FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
echo "Restauration vérifiée avec succès."
