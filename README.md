# AX-ERP

AX-ERP는 전자제조기업용 전사적 자원관리(ERP)의 **정식 Rust 코어(`services/`)**, **MVP 독립 웹 UI(`web/`)**, 설계 명세(v1~v5), 그리고 레퍼런스 프로토타입(`prototype/`)을 포함하는 저장소다.

## 구성

| 영역 | 경로 | 설명 |
|---|---|---|
| **Rust ERP Core API** | `services/crates/ax-erp-api` | Axum 0.7 + sqlx 0.8 + PostgreSQL `axedp.erp` (`:4020`, 41 tables) |
| **Outbox Relay Worker** | `services/crates/ax-erp-worker` | CloudEvents `1.0` 멀티 라우팅(`WMS`/`EIS`/`CRM`/`Archive`), 재시도 및 DLQ |
| **공통 / 도메인 / 동기화** | `services/crates/{erp-core,erp-domain,erp-master-sync}` | Keycloak RS256 JWKS(`aud=ax-erp-api`, `sub`), 동적 채번(`{SEQ:N}`), MDM/WMS/CRM 멱등 동기화 |
| **MVP 독립 웹 UI** | `web/` | CEO Executive, 매출/재고 Trend, SCM/Production Control Tower, Inventory, AI Copilot (`:5183`) |
| **레퍼런스 프로토타입** | `prototype/` | FastAPI + React + PostgreSQL (`erp_proto`, 기능 명세/시나리오 Oracle) |
| **설계 명세** | `1.0_*.md` ~ `5.8_*.md` | 메뉴 구조, 기능/화면 정의서, ERD, OpenAPI, MVP/Pilot 계획 |

## 구현된 도메인 (`services/`)

- **Wave 1 O2C**: 고객, 수주 생성/확정/취소, 출하지시, WMS 출고소비(멱등), 송장/AR/매출인식
- **Phase 2 코어**: Procurement(MM), Inventory/LOT·Serial(FIFO), Production/MRP(MES 완료 대사), Quality(QMS 연계/SPC `Cp·Cpk`/CAPA), FI/CO(복식부기/시산표/AR·AP 자동기표/기간마감), Engineering(BOM 트리/ECO), SCM(수요예측/MAPE/S&OP)
- **MVP 대시보드 & AI Copilot**: `GET /api/v1/dashboard/{executive,scm-control-tower,production-control-tower,inventory,trends}`, `GET /api/v1/copilot/briefing`, `POST /api/v1/copilot/ask` (`rule-based-v1` 기본, `COPILOT_MODE=gemini` 확장 + 자동 폴백)
- **연계 어댑터 (`X-Internal-Event-Secret` + 멱등 Inbox)**: `mdm-item-*`, `mdm-partner-upserted`(`CUSTOMER`/`VENDOR`/`BOTH`), `mdm-bom-released`, `wms-goods-issue`, `wms-stock-adjusted`, `crm-erp-handoff-requested`, `mes-completion`, `qms-inspection-completed`, `scm-sop-approved`

## 빠른 시작 및 검증

```bash
# 1. Rust 빌드 및 단위 테스트 (23/23)
cd services
cargo test --workspace

# 2. API / Worker 기동 (:4020)
DATABASE_URL="postgresql://greeme:CHANGE_ME@127.0.0.1:15432/axedp" \
AUTH_REQUIRED=true \
KEYCLOAK_ISSUER="http://127.0.0.1:8081/realms/ax-enterprise" \
KEYCLOAK_AUDIENCE="ax-erp-api" \
cargo run --release --bin ax-erp-api

# 3. MVP 독립 웹 UI (:5183)
python3 -m http.server 5183 --directory web

# 4. 전체 자동 회귀 E2E 게이트 (9/9, confidential ax-erp-cli 클라이언트)
./services/tests/e2e/phase2_e2e_smoke.sh
```

> `DEMO` 6개월 시드 적재/원복은 `services/migrations/seed_demo.sql` 및 `cleanup_demo.sql`을 사용한다.

## 주요 문서

- [docs/rust-migration-plan.md](docs/rust-migration-plan.md) — Rust 표준화 전환 계획 및 도메인 로드맵
- [docs/mvp-demo-runbook.md](docs/mvp-demo-runbook.md) — Week 6 MVP 시연 런북 및 Gemini Copilot 전환
- [docs/pilot-integration-map.md](docs/pilot-integration-map.md) — Pilot 단계 `AX-MES`/`AX-QMS`/`AX-SCM` 발행기 연계 설정
- [docs/cutover-runbook.md](docs/cutover-runbook.md) — `:4020` 전환(Cutover) 및 롤백 절차
- [services/README.md](services/README.md) — Rust 워크스페이스 상세 환경변수
- [prototype/README.md](prototype/README.md) — 레퍼런스 프로토타입 실행 가이드
