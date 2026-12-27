#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Daily Operational Verification Suite (selftest + check + SSO + backup + restore dry-run + cleanup + JSON report)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${LOG_DIR:-${REPO_DIR}/logs}"
PG_CONTAINER="${PG_CONTAINER:-ax-postgres}"
mkdir -p "${LOG_DIR}"
TS="$(date +%Y%m%d_%H%M%S)"
START_EPOCH="$(date +%s)"
REPORT="${LOG_DIR}/ops_daily_${TS}.json"

notify_failure() {
  local rc=$?
  local line="${1:-unknown}"
  if [[ -n "${OPS_WEBHOOK_URL:-}" ]]; then
    curl -fsS -m 5 -X POST -H "Content-Type: application/json" \
      -d "{\"text\":\"AX-ERP ops_daily_all.sh FAILED (exit=${rc}, line=${line}, host=$(hostname))\"}" \
      "${OPS_WEBHOOK_URL}" >/dev/null 2>&1 || true
  fi
}
trap 'notify_failure $LINENO' ERR

run_step() {
  local name="$1"
  local cmd="$2"
  if "${cmd}"; then
    echo "OK"
  else
    echo "FAIL"
    return 1
  fi
}

echo "=== AX-ERP DAILY OPS ALL START ($(date -Iseconds)) ==="
S_SELF="$(run_step selftest "${SCRIPT_DIR}/ops_selftest.sh")"
echo "---"
S_CHECK="$(run_step check "${SCRIPT_DIR}/ops_check.sh")"
echo "---"
S_SSO="$(run_step sso "${SCRIPT_DIR}/ops_sso_check.sh")"
echo "---"
S_BACKUP="$(run_step backup "${SCRIPT_DIR}/ops_backup.sh")"
echo "---"
S_RESTORE="$(run_step restore "${SCRIPT_DIR}/ops_restore_test.sh")"
echo "---"
S_CLEANUP="$(run_step cleanup "${SCRIPT_DIR}/ops_cleanup.sh")"

ERP_TABLES="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='erp';" 2>/dev/null || echo 0)"
OUTBOX_PENDING_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.outbox WHERE published_at IS NULL AND archived_at IS NULL;" 2>/dev/null || echo 0)"
DLQ_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.outbox WHERE archived_at IS NOT NULL;" 2>/dev/null || echo 0)"
TAX_CODES_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.tax_code_mappings;" 2>/dev/null || echo 0)"
PENDING_CR_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.master_change_requests WHERE status='PENDING';" 2>/dev/null || echo 0)"
PENDING_REOPEN_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.period_reopen_requests WHERE status='PENDING';" 2>/dev/null || echo 0)"
KPI_SNAPSHOTS_COUNT="$(docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "SELECT COUNT(*) FROM erp.monthly_kpi_snapshots;" 2>/dev/null || echo 0)"
API_HEALTH_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${ERP_URL:-http://127.0.0.1:4020}/health" 2>/dev/null || echo 000)"
AUTH_401_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${ERP_URL:-http://127.0.0.1:4020}/api/v1/system/runtime-status" 2>/dev/null || echo 000)"
WEB_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${WEB_URL:-http://127.0.0.1:5184}/" 2>/dev/null || echo 000)"
KEYCLOAK_CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8081/realms/ax-enterprise/.well-known/openid-configuration 2>/dev/null || echo 000)"
API_COUNT="$(pgrep -fc '/ax-erp-api$' || echo 0)"
WORKER_COUNT="$(pgrep -fc '/ax-erp-worker$' || echo 0)"
PG_STATUS="$(docker inspect -f '{{.State.Status}}' "${PG_CONTAINER}" 2>/dev/null || echo missing)"
LATEST_BACKUP="$(ls -1t "${REPO_DIR}/backups"/axedp_erp_*.sql.gz 2>/dev/null | head -n 1 || true)"
LATEST_BACKUP_FILE=""
LATEST_BACKUP_BYTES=0
if [[ -n "${LATEST_BACKUP}" && -f "${LATEST_BACKUP}" ]]; then
  LATEST_BACKUP_FILE="$(basename "${LATEST_BACKUP}")"
  LATEST_BACKUP_BYTES="$(wc -c < "${LATEST_BACKUP}")"
fi
DISK_PCT="$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')"
GIT_HEAD="$(git -C "${REPO_DIR}" rev-parse --short HEAD 2>/dev/null || echo unknown)"
DURATION_SEC="$(( $(date +%s) - START_EPOCH ))"

cat > "${REPORT}" <<EOF
{
  "timestamp": "$(date -Iseconds)",
  "duration_sec": ${DURATION_SEC},
  "git_head": "${GIT_HEAD}",
  "pg_status": "${PG_STATUS}",
  "latest_backup_file": "${LATEST_BACKUP_FILE}",
  "latest_backup_bytes": ${LATEST_BACKUP_BYTES},
  "api_health_code": ${API_HEALTH_CODE},
  "auth_401_code": ${AUTH_401_CODE},
  "web_code": ${WEB_CODE},
  "keycloak_code": ${KEYCLOAK_CODE},
  "api_count": ${API_COUNT},
  "worker_count": ${WORKER_COUNT},
  "erp_tables": ${ERP_TABLES},
  "outbox_pending_count": ${OUTBOX_PENDING_COUNT},
  "dlq_count": ${DLQ_COUNT},
  "tax_codes_count": ${TAX_CODES_COUNT},
  "pending_cr_count": ${PENDING_CR_COUNT},
  "pending_reopen_count": ${PENDING_REOPEN_COUNT},
  "kpi_snapshots_count": ${KPI_SNAPSHOTS_COUNT},
  "disk_pct": ${DISK_PCT},
  "ops_selftest": "$(echo "${S_SELF}" | tail -n 1)",
  "ops_check": "$(echo "${S_CHECK}" | tail -n 1)",
  "ops_sso_check": "$(echo "${S_SSO}" | tail -n 1)",
  "ops_backup": "$(echo "${S_BACKUP}" | tail -n 1)",
  "ops_restore_test": "$(echo "${S_RESTORE}" | tail -n 1)",
  "ops_cleanup": "$(echo "${S_CLEANUP}" | tail -n 1)",
  "status": "OK"
}
EOF
echo "REPORT SAVED: ${REPORT}"
DLQ_WARN_MAX="${DLQ_WARN_MAX:-5}"
if [[ "${DLQ_COUNT}" -gt "${DLQ_WARN_MAX}" ]]; then
  echo "WARN: outbox dlq_count=${DLQ_COUNT} exceeds DLQ_WARN_MAX=${DLQ_WARN_MAX}" >&2
  if [[ -n "${OPS_WEBHOOK_URL:-}" ]]; then
    curl -fsS -m 5 -X POST -H "Content-Type: application/json" \
      -d "{\"text\":\"AX-ERP WARNING: outbox dlq_count=${DLQ_COUNT} exceeds DLQ_WARN_MAX=${DLQ_WARN_MAX} (host=$(hostname))\"}" \
      "${OPS_WEBHOOK_URL}" >/dev/null 2>&1 || true
  fi
fi
DISK_WARN_MAX="${DISK_WARN_MAX:-80}"
if [[ "${DISK_PCT}" -ge "${DISK_WARN_MAX}" ]]; then
  echo "WARN: disk usage=${DISK_PCT}% exceeds DISK_WARN_MAX=${DISK_WARN_MAX}%" >&2
  if [[ -n "${OPS_WEBHOOK_URL:-}" ]]; then
    curl -fsS -m 5 -X POST -H "Content-Type: application/json" \
      -d "{\"text\":\"AX-ERP WARNING: disk usage=${DISK_PCT}% exceeds DISK_WARN_MAX=${DISK_WARN_MAX}% (host=$(hostname))\"}" \
      "${OPS_WEBHOOK_URL}" >/dev/null 2>&1 || true
  fi
fi
echo "=== DAILY OPS ALL: OK ==="
"${SCRIPT_DIR}/ops_summary.sh" 1 || true
