# AX-ERP `:4020` Rust 전환 (Cutover) 런북

> 대상: `AX-Platform/platform/apps/erp` (NestJS `:4020`) → `AX-ERP/services` (`ax-erp-api` `:4020`, `ax-erp-worker`)  
> 전제: 중앙 PostgreSQL `axedp` (`erp` 스키마), Keycloak(`ax-enterprise`, `:8081`), `AX-WMS`(`:4030`)

## 1. 사전 확인 (병렬 기동)
1. 스키마는 기존 `erp` 스키마(15개 테이블)와 1:1 호환된다. `ax-erp-api`를 **임시 포트(`:4021`)**로 먼저 기동한다.
   ```bash
   cd services
   DATABASE_URL="postgresql://.../axedp" \
   PORT=4021 \
   AUTH_REQUIRED=true \
   KEYCLOAK_ISSUER="http://127.0.0.1:8081/realms/ax-enterprise" \
   KEYCLOAK_AUDIENCE="ax-erp-api" \
   INTERNAL_EVENT_SECRET="<shared-secret>" \
   WMS_SHIPMENT_INSTRUCTION_URL="http://127.0.0.1:4030/api/v1/internal/events/erp-shipment-instruction-issued" \
   cargo run --release --bin ax-erp-api
   ```
2. Smoke 테스트 실행:
   ```bash
   ERP_URL=http://127.0.0.1:4021 \
   WMS_URL=http://127.0.0.1:4030 \
   KEYCLOAK_ISSUER=http://127.0.0.1:8081/realms/ax-enterprise \
   TOKEN="<Keycloak JWT>" \
   ./services/tests/e2e/cutover_smoke.sh
   ```

## 2. `:4020` 트래픽 전환
1. 기존 NestJS `@ax/erp` (`:4020`) 프로세스 정상 종료
2. `PORT=4020`으로 `ax-erp-api` 및 `ax-erp-worker` 기동
3. `ERP_URL=http://127.0.0.1:4020 ./services/tests/e2e/cutover_smoke.sh` 재실행
4. `AX-WMS` `OutboundOrder` → `Goods Issue` → `erp.billing_dues` → `POST /invoices` 1건 관통 확인

## 3. 즉시 롤백 절차
- 스키마 호환성이 유지되므로(파괴적 변경 없음), `ax-erp-api`/`ax-erp-worker` 종료 후 기존 NestJS `@ax/erp`를 `:4020`으로 재기동하면 즉시 복구된다.
