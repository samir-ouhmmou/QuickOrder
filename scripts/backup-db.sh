#!/usr/bin/env bash
set -euo pipefail

CONTAINER="${CONTAINER:-quikorder-db}"
DB_NAME="${DB_NAME:-quikorder}"
DB_USER="${DB_USER:-quikorder}"
OUTPUT_DIR="${OUTPUT_DIR:-backups}"

mkdir -p "$OUTPUT_DIR"
DUMP_FILE="$OUTPUT_DIR/quickorder_$(date +%Y%m%d_%H%M%S).dump"

echo "Sauvegarde de $DB_NAME depuis $CONTAINER vers $DUMP_FILE..."
docker exec "$CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" -F c -f /tmp/quickorder_backup.dump
docker cp "$CONTAINER:/tmp/quickorder_backup.dump" "$DUMP_FILE"
docker exec "$CONTAINER" rm -f /tmp/quickorder_backup.dump

test -s "$DUMP_FILE"
echo "Sauvegarde terminée : $DUMP_FILE"
