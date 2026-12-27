#!/usr/bin/env bash
set -euo pipefail

# AX-ERP PostgreSQL Schema Backup Script (erp schema)
PG_CONTAINER="${PG_CONTAINER:-ax-postgres}"
PG_USER="${PG_USER:-greeme}"
PG_DB="${PG_DB:-axedp}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
KEEP_COUNT="${KEEP_COUNT:-7}"

mkdir -p "${BACKUP_DIR}"
TS="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/axedp_erp_${TS}.sql.gz"

echo "=== AX-ERP BACKUP START ($(date -Iseconds)) ==="
docker exec "${PG_CONTAINER}" pg_dump -U "${PG_USER}" -d "${PG_DB}" --schema=erp --no-owner --no-privileges | gzip > "${OUT_FILE}"

SIZE_BYTES="$(wc -c < "${OUT_FILE}")"
if [[ "${SIZE_BYTES}" -lt 1024 ]]; then
  echo "BACKUP FAILED: file too small (${SIZE_BYTES} bytes)" >&2
  rm -f "${OUT_FILE}"
  exit 1
fi

echo "BACKUP OK: ${OUT_FILE} (${SIZE_BYTES} bytes)"

# Keep only the latest KEEP_COUNT backups
mapfile -t OLD_FILES < <(ls -1t "${BACKUP_DIR}"/axedp_erp_*.sql.gz 2>/dev/null | tail -n +$((KEEP_COUNT + 1)) || true)
if [[ "${#OLD_FILES[@]}" -gt 0 ]]; then
  rm -f "${OLD_FILES[@]}"
  echo "PRUNED ${#OLD_FILES[@]} old backup(s)"
fi
