# AX-ERP Rust 표준화 전환 계획 (B안)

> 확정일: 2026-12-25  
> 기준선: `AX-Platform/platform/apps/erp` (Wave 1 O2C, NestJS 10 + Prisma 6, 15개 모델) → `AX-WMS` / `AX-CRM` 표준 Rust(Axum 0.7 + sqlx 0.8 + PostgreSQL `erp` 스키마)

## 1. 역할 분리 확정 (Step 1)

| 구성요소 | 역할 | 정책 |
|---|---|---|
| `AX-ERP/prototype/` (Python FastAPI) | 기능 명세·업무 규칙·시나리오 레퍼런스 (Oracle) | 대규모 신규 포팅 대상에서 제외. 기존 테스트·화면은 참고용으로 보존 |
| `AX-ERP/services/` (Rust Cargo Workspace) | **정식 ERP 코어 (`ax-erp-api` `:4020`, `ax-erp-worker`)** | `AX-WMS` / `AX-CRM` / `AX-EHS`와 동일한 Rust + sqlx + PostgreSQL 표준 스택 |
| `AX-Platform/platform/apps/erp` (NestJS) | Wave 1 기존 기준 구현체 | Rust 코어가 Wave 1 O2C E2E 게이트 통과 후 `:4020` 트래픽 전환(Strangler Fig) |

## 2. Crate 구조 (Step 2 — Phase 0)

`AX-WMS/services/` 레이아웃을 그대로 따른다.

```text
services/
  Cargo.toml
  migrations/
    0001_wave1_o2c.sql          # PostgreSQL `erp` 스키마 (Prisma 15개 모델 1:1)
  crates/
    erp-core/                   # 설정, DB 풀, RFC 7807 에러, 채번(code_rules), EventEnvelope, Inbox/Outbox
    erp-domain/                 # Wave 1 O2C 상태 정책, Decimal 계산, DTO/엔티티, 단위 테스트
    erp-master-sync/            # MDM 품목/거래처·WMS 창고 멱등 동기화, CRM handoff 수신
    ax-erp-api/                 # Axum 0.7 HTTP API (:4020)
    ax-erp-worker/              # Transactional Outbox HTTP Relay 워커
```

### 의존성 표준 (`AX-WMS` / `AX-CRM` 정렬)
- Rust `edition = "2021"`, `resolver = "2"`
- `axum 0.7`, `tokio 1.38`, `sqlx 0.8` (`postgres`, `chrono`, `uuid`, `json`, `rust_decimal`, `migrate`)
- `rust_decimal 1.36` (모든 수량·단가·금액 연산 — 부동소수점 사용 금지)
- `uuid 1.8` (`v7` 우선, `v4`/`v5` 호환), `chrono 0.4`, `reqwest 0.12` (`rustls-tls`)
- `tracing` / `tracing-subscriber`, `tower-http 0.5`

## 3. Wave 1 O2C 1:1 API 및 이벤트 계약 (Step 3 — Phase 1)

| Method & Path | 역할 | 상태 코드 |
|---|---|---|
| `GET /health` | 인증 예외 헬스체크 (`{"status":"ok"}`) | `200` |
| `GET /customers`, `GET /customers/:id`, `POST /customers` | 고객 마스터 조회·생성 | `200`, `201` |
| `GET /sales-orders`, `GET /sales-orders/:id`, `POST /sales-orders` | 수주 조회·생성 (`DRAFT`) | `200`, `201` |
| `POST /sales-orders/:id/confirm` | 확정 → ATP(stub) → 출하지시(`ShipmentInstruction`) + Outbox 2건 | `200` |
| `POST /sales-orders/:id/cancel` | 취소 (`DRAFT`만 허용) + Outbox 1건 | `200` |
| `POST /invoices`, `GET /invoices/:id` | `PENDING` BillingDue 집계 → Invoice/AR/매출인식 + Outbox 1건 | `201`, `200` |
| `POST /internal/events/wms-goods-issue` | WMS 출고완료 멱등 소비 → 수주/출하지시 상태 전이 + BillingDue 생성 | `200` |
| `POST /internal/events/mdm-item-upserted` | MDM 품목 Projection 동기화 (`erp.item_references`) | `200` |
| `POST /internal/events/mdm-item-deactivated` | MDM 품목 비활성화 (`INACTIVE`) | `200` |
| `POST /internal/events/mdm-partner-upserted` | MDM 거래처 → 고객 마스터 동기화 (`erp.customers`) | `200` |
| `POST /internal/events/wms-warehouse-synced` | WMS 창고 Projection 동기화 (`erp.warehouse_references`) | `200` |
| `POST /internal/events/crm-erp-handoff-requested` | CRM→ERP 인계 요청 멱등 접수 (Phase 2 확장 지점) | `202` |

### Outbox 이벤트 타입
- `erp.sales-order.confirmed`
- `erp.sales-order.cancelled`
- `erp.shipment-instruction.issued`
- `erp.invoice.issued`

### Wave 1 Cutover Gate (검증 통과 조건)
1. `cargo test --workspace` 및 `cargo check --workspace` 통과
2. PostgreSQL `erp` 스키마 마이그레이션(`0001_wave1_o2c.sql`) 적용 성공
3. 수주 10 EA 생성·확정 → `ShipmentInstruction` 및 Outbox 적재 확인
4. WMS `goods-issue` 소비 → 수주 `ISSUED` 전이, `BillingDue` 1건 생성
5. 동일 `goods-issue` 이벤트 `id` 재전송 → `applied: false`, `BillingDue` 1건 유지(멱등)
6. `POST /invoices` → Invoice `10000`, `BillingDue` `BILLED`, `ArEntry` `OPEN`, `RevenueRecognition` `10000`
7. `AX-Platform` 통합 환경에서 `:4020` 트래픽 전환 전 Keycloak OIDC(`ax-enterprise`) JWKS 검증 실연동 완료

## 4. Phase 2 — `AX-ERP/prototype` 도메인 선별 흡수 로드맵 (Step 4)

Python → NestJS → Rust의 이중 포팅을 제거하고, 아래 순서로 **`AX-ERP/services/`에 직접 구현**한다.

| 순서 | 모듈 | `prototype/` 레퍼런스 | 주요 흡수 대상 |
|---|---|---|---|
| 1 | **Procurement (MM)** | `app/procurement_ext.py`, `app/main.py` | PR/PO, 입고(`GoodsReceipt`), 공급업체 평가, 구매계약 |
| 2 | **Inventory / LOT·Serial** | `app/lot_tracking.py` | 재고 수불 원장, FIFO LOT 소진, 정합성 점검 |
| 3 | **Production / MRP** | `app/production_ext.py`, `app/mes_completion.py` | 생산오더, 작업지시, MES 완료실적 대사, 단일/다단계 MRP(필요 시 병렬화) |
| 4 | **Quality (QMS 연계)** | `app/quality_ext.py` | 검사기준, SPC/Cp·Cpk, 8D/CAPA (단, `AX-QMS` 소유 경계와 중복 방지) |
| 5 | **Finance / Controlling (FI/CO)** | `app/finance_ext.py` | 복식부기 전표, AR 수금/AP 지급, 기간 마감 잠금, 원가 집계 |
| 6 | **Engineering / SCM** | `app/engineering.py`, `app/scm.py` | BOM 전개, S&OP/공급계획 집계 |

> 참고: `AX-ERP/services/`는 `AX-Platform`과의 최종 저장소 병합(submodule 또는 monorepo `platform/services/ax-erp` 이관)을 고려해 외부 경로 의존성이 없는 독립 Cargo Workspace로 유지한다.
