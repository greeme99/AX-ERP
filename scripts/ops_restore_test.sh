#!/usr/bin/env bash
set -euo pipefail

# AX-ERP PostgreSQL Backup Restore Dry-Run Verifier
PG_CONTAINER="${PG_CONTAINER:-ax-postgres}"
PG_USER="${PG_USER:-greeme}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
TEST_DB="${TEST_DB:-axedp_restore_test}"

echo "=== AX-ERP RESTORE TEST ($(date -Iseconds)) ==="
LATEST="$(ls -1t "${BACKUP_DIR}"/axedp_erp_*.sql.gz 2>/dev/null | head -n 1 || true)"
if [[ -z "${LATEST}" ]]; then
  echo "No backup found in ${BACKUP_DIR}/ — running scripts/ops_backup.sh first"
  ./scripts/ops_backup.sh
  LATEST="$(ls -1t "${BACKUP_DIR}"/axedp_erp_*.sql.gz | head -n 1)"
fi

echo "TESTING: ${LATEST}"
gzip -t "${LATEST}"

cleanup() {
  docker exec "${PG_CONTAINER}" psql -U "${PG_USER}" -d postgres -c "DROP DATABASE IF EXISTS ${TEST_DB};" >/dev/null 2>&1 || true
}
trap cleanup EXIT

cleanup
docker exec "${PG_CONTAINER}" psql -U "${PG_USER}" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${TEST_DB};" >/dev/null
gunzip -c "${LATEST}" | docker exec -i "${PG_CONTAINER}" psql -U "${PG_USER}" -d "${TEST_DB}" -v ON_ERROR_STOP=0 >/dev/null 2>&1
TBL_CNT="$(docker exec "${PG_CONTAINER}" psql -U "${PG_USER}" -d "${TEST_DB}" -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='erp';")"
echo "RESTORED erp tables=${TBL_CNT}"
if [[ "${TBL_CNT}" -lt 80 ]]; then
  echo "RESTORE TEST: FAILED (expected >=80 tables, got ${TBL_CNT})" >&2
  exit 1
fi
echo "RESTORE TEST: OK"
