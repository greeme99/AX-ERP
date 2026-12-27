#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Webhook Notification Pre-flight Test CLI
# Usage:
#   OPS_WEBHOOK_URL=https://hooks.example.com/... ./scripts/ops_notify_test.sh
#   ./scripts/ops_notify_test.sh --dry-run
DRY_RUN=false
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
fi

PAYLOAD="{\"text\":\"AX-ERP OPS NOTIFY TEST (host=$(hostname), time=$(date -Iseconds))\"}"

if [[ "${DRY_RUN}" == "true" ]]; then
  echo "DRY-RUN PAYLOAD: ${PAYLOAD}"
  echo "OPS NOTIFY TEST: DRY-RUN OK"
  exit 0
fi

if [[ -z "${OPS_WEBHOOK_URL:-}" ]]; then
  echo "USAGE: OPS_WEBHOOK_URL=https://hooks.example.com/... $0 (or $0 --dry-run)" >&2
  exit 1
fi

curl -fsS -m 5 -X POST -H "Content-Type: application/json" -d "${PAYLOAD}" "${OPS_WEBHOOK_URL}" >/dev/null
echo "OPS NOTIFY TEST: OK (sent to OPS_WEBHOOK_URL)"
