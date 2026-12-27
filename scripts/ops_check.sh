#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Production Operational Health Check Script
PG_CONTAINER="${PG_CONTAINER:-ax-postgres}"
ERP_URL="${ERP_URL:-http://127.0.0.1:4020}"
WEB_URL="${WEB_URL:-http://127.0.0.1:5184}"

echo "=== AX-ERP OPS CHECK ($(date -Iseconds)) ==="
API_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${ERP_URL}/health" || echo 000)"
WEB_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${WEB_URL}/" || echo 000)"
echo "API  :4020 /health -> HTTP ${API_CODE}"
echo "WEB  :5184 /       -> HTTP ${WEB_CODE}"

WORKER_CNT="$(pgrep -fc '/ax-erp-worker$' || true)"
API_CNT="$(pgrep -fc '/ax-erp-api$' || true)"
echo "PROC ax-erp-api=${API_CNT} ax-erp-worker=${WORKER_CNT}"

docker exec "${PG_CONTAINER}" psql -U greeme -d axedp -t -A -c "
SELECT 'DB   tables=' || COUNT(*) FROM information_schema.tables WHERE table_schema='erp'
UNION ALL SELECT 'DB   outbox_pending=' || COUNT(*) FROM erp.outbox WHERE published_at IS NULL AND archived_at IS NULL
UNION ALL SELECT 'DB   outbox_dlq=' || COUNT(*) FROM erp.outbox WHERE archived_at IS NOT NULL
UNION ALL SELECT 'DB   tax_codes=' || COUNT(*) FROM erp.tax_code_mappings
UNION ALL SELECT 'DB   pending_cr=' || COUNT(*) FROM erp.master_change_requests WHERE status='PENDING'
UNION ALL SELECT 'DB   kpi_snapshots=' || COUNT(*) FROM erp.monthly_kpi_snapshots;"

DISK_MAX_PCT="${DISK_MAX_PCT:-90}"
DISK_PCT="$(df -P / | awk 'NR==2 {gsub("%","",$5); print $5}')"
PG_STATUS="$(docker inspect -f '{{.State.Status}}' "${PG_CONTAINER}" 2>/dev/null || echo missing)"
KC_CODE="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8081/realms/ax-enterprise/.well-known/openid-configuration || echo 000)"
AUTH_401="$(curl -s -o /dev/null -w '%{http_code}' "${ERP_URL}/api/v1/system/runtime-status" || echo 000)"
echo "DB_PG ${PG_CONTAINER} -> ${PG_STATUS}"
echo "KEYCLOAK :8081 -> HTTP ${KC_CODE}"
echo "AUTH_401 /system/runtime-status -> HTTP ${AUTH_401}"
echo "DISK / usage -> ${DISK_PCT}% (max ${DISK_MAX_PCT}%)"

if [[ "${API_CODE}" != "200" || "${WEB_CODE}" != "200" || "${WORKER_CNT}" -lt 1 || "${PG_STATUS}" != "running" || "${KC_CODE}" != "200" || "${AUTH_401}" != "401" || "${DISK_PCT}" -ge "${DISK_MAX_PCT}" ]]; then
  echo "OPS CHECK: FAILED" >&2
  exit 1
fi
echo "OPS CHECK: OK"
