#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Daily Ops Report Summary CLI (usage: ./scripts/ops_summary.sh [COUNT=1])
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
LOG_DIR="${LOG_DIR:-${REPO_DIR}/logs}"
COUNT="${1:-1}"

if ! [[ "${COUNT}" =~ ^[0-9]+$ ]] || [[ "${COUNT}" -lt 1 ]]; then
  echo "USAGE: $0 [COUNT>=1]" >&2
  exit 1
fi

mapfile -t FILES < <(ls -1t "${LOG_DIR}"/ops_daily_*.json 2>/dev/null | head -n "${COUNT}" || true)
if [[ "${#FILES[@]}" -eq 0 ]]; then
  echo "NO REPORT FOUND in ${LOG_DIR} (run ./scripts/ops_daily_all.sh first)" >&2
  exit 1
fi

python3 - "${FILES[@]}" <<'PY'
import json, sys, os
for path in sys.argv[1:]:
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
