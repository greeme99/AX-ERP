#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Operational Scripts Self-Test (syntax & executable bit)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS=(
  "ops_check.sh"
  "ops_sso_check.sh"
  "ops_backup.sh"
  "ops_restore_test.sh"
  "ops_cleanup.sh"
  "ops_daily_all.sh"
  "ops_selftest.sh"
)

echo "=== AX-ERP OPS SELFTEST START ($(date -Iseconds)) ==="
for s in "${SCRIPTS[@]}"; do
  p="${SCRIPT_DIR}/${s}"
  if [[ ! -f "${p}" ]]; then
    echo "FAIL: missing ${s}" >&2
    exit 1
  fi
  if [[ ! -x "${p}" ]]; then
    echo "FAIL: not executable ${s}" >&2
    exit 1
  fi
  bash -n "${p}"
  echo "OK   ${s}"
done
echo "OPS SELFTEST: OK"
