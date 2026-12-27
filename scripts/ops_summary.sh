#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Latest Daily Ops Report 1-Line Summary CLI
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${LOG_DIR:-${REPO_DIR}/logs}"

LATEST="$(ls -1t "${LOG_DIR}"/ops_daily_*.json 2>/dev/null | head -n 1 || true)"
if [[ -z "${LATEST}" || ! -f "${LATEST}" ]]; then
  echo "NO REPORT FOUND in ${LOG_DIR} (run ./scripts/ops_daily_all.sh first)" >&2
  exit 1
fi

python3 - "${LATEST}" <<'PY'
import json, sys, os
path = sys.argv[1]
with open(path, encoding="utf-8") as f:
    d = json.load(f)
print(
    f"AX-ERP OPS [{d.get('status','?')}] {d.get('timestamp','?')} "
    f"| API={d.get('api_health_code','?')} AUTH401={d.get('auth_401_code','?')} "
    f"WEB={d.get('web_code','?')} KC={d.get('keycloak_code','?')} PG={d.get('pg_status','?')} "
    f"| PROC={d.get('api_count','?')}/{d.get('worker_count','?')} "
    f"| PENDING={d.get('outbox_pending_count','?')} DLQ={d.get('dlq_count','?')} "
    f"CR={d.get('pending_cr_count','?')} REOPEN={d.get('pending_reopen_count','?')} "
    f"| DISK={d.get('disk_pct','?')}% BACKUP={d.get('latest_backup_bytes','?')}B "
    f"| {d.get('duration_sec','?')}s | {os.path.basename(path)}"
)
PY
