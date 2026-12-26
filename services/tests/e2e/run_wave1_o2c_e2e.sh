#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICES_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.e2e.yml"
PG_CONTAINER="${PG_CONTAINER:-ax-erp-wave1-e2e-pg}"

cleanup() {
  if [[ "${KEEP_DB:-0}" != "1" ]]; then
    docker compose -f "${COMPOSE_FILE}" down -v --remove-orphans >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "[1/4] Building ax-erp-api and ax-erp-worker..."
cargo build --manifest-path "${SERVICES_DIR}/Cargo.toml" --bin ax-erp-api --bin ax-erp-worker

echo "[2/4] Starting ephemeral PostgreSQL 16..."
docker compose -f "${COMPOSE_FILE}" up -d --wait

echo "[3/4] Applying SQL migrations (0001_wave1_o2c, 0002_procurement_mm, 0003_inventory_lot, 0004_shipment_line_lot_reservations)..."
docker exec -i "${PG_CONTAINER}" psql -v ON_ERROR_STOP=1 -U erp_e2e -d axedp_e2e \
  < "${SERVICES_DIR}/migrations/0001_wave1_o2c.sql"
docker exec -i "${PG_CONTAINER}" psql -v ON_ERROR_STOP=1 -U erp_e2e -d axedp_e2e \
  < "${SERVICES_DIR}/migrations/0002_procurement_mm.sql"
docker exec -i "${PG_CONTAINER}" psql -v ON_ERROR_STOP=1 -U erp_e2e -d axedp_e2e \
  < "${SERVICES_DIR}/migrations/0003_inventory_lot.sql"
docker exec -i "${PG_CONTAINER}" psql -v ON_ERROR_STOP=1 -U erp_e2e -d axedp_e2e \
  < "${SERVICES_DIR}/migrations/0004_shipment_line_lot_reservations.sql"

echo "[4/4] Running Wave 1 O2C + Keycloak RS256 JWKS E2E suite..."
python3 "${SCRIPT_DIR}/wave1_o2c_e2e.py"
