#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Daily Operational Verification Suite (check + SSO + backup + restore dry-run)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== AX-ERP DAILY OPS ALL START ($(date -Iseconds)) ==="
"${SCRIPT_DIR}/ops_check.sh"
echo "---"
"${SCRIPT_DIR}/ops_sso_check.sh"
echo "---"
"${SCRIPT_DIR}/ops_backup.sh"
echo "---"
"${SCRIPT_DIR}/ops_restore_test.sh"
echo "=== DAILY OPS ALL: OK ==="
