#!/usr/bin/env bash
set -euo pipefail

# AX-ERP Retention Cleanup Script for logs/ and backups/
KEEP_LOGS="${KEEP_LOGS:-14}"
KEEP_BACKUPS="${KEEP_BACKUPS:-7}"

echo "=== AX-ERP CLEANUP START ($(date -Iseconds)) ==="
PRUNED_LOGS=0
if [[ -d logs ]]; then
  mapfile -t OLD_LOGS < <(ls -1t logs/ops_daily_*.json 2>/dev/null | tail -n +$((KEEP_LOGS + 1)) || true)
  if [[ "${#OLD_LOGS[@]}" -gt 0 ]]; then
    rm -f "${OLD_LOGS[@]}"
    PRUNED_LOGS="${#OLD_LOGS[@]}"
  fi
fi

PRUNED_BACKUPS=0
if [[ -d backups ]]; then
  mapfile -t OLD_BKS < <(ls -1t backups/axedp_erp_*.sql.gz 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) || true)
  if [[ "${#OLD_BKS[@]}" -gt 0 ]]; then
    rm -f "${OLD_BKS[@]}"
    PRUNED_BACKUPS="${#OLD_BKS[@]}"
  fi
fi

echo "CLEANUP OK: pruned_logs=${PRUNED_LOGS} (keep=${KEEP_LOGS}), pruned_backups=${PRUNED_BACKUPS} (keep=${KEEP_BACKUPS})"
