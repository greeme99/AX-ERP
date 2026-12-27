# AX-ERP 적용 프로필

`e2e-playbook` 범용 절차를 **AX-ERP**에 적용할 때의 기준이다. 기존 `llm-tco-simulator.md`(단일 HTML 계산기 프로필)를 AX-ERP 환경으로 대체한 문서다.

## 1. 앱 구조 및 실행 환경

| 구성 | 경로 / 주소 | 비고 |
|---|---|---|
| Backend API | `services/crates/ax-erp-api` (`http://127.0.0.1:4020`) | Rust Axum, `/health` `200`, 보호 API 미인증 `401` |
| Frontend Web | `apps/erp-web` (`http://127.0.0.1:5184`) | Next.js 15 App Router (`src/app/page.tsx` 통합 셸) |
| Database | PostgreSQL container `ax-postgres` / DB `axedp` | `erp` 스키마 89 테이블 (`0001`~`0041`) |
| Auth / SSO | Keycloak container `ax-keycloak` (`http://127.0.0.1:8081`) | realm `ax-enterprise`, 자동 E2E 전용 `ax-erp-cli` |
| Cargo target | `/home/summm1/cargo-target/` | `CARGO_TARGET_DIR` 지정 |
| Node/npm PATH | `/home/summm1/.local/share/fnm/node-versions/v22.23.5/installation/bin` | fnm Node 22 |

- `apps/erp-web/src/lib/menu.ts`의 `DOMAIN_MENUS`가 9대 업무 영역(영업·수주, 생산·계획, 구매·자재, 품질·규제, 물류·유통, 재무·원가, HR, 시스템 + 대시보드)의 단일 메뉴·T-Code 레지스트리다.
- `apps/erp-web/src/lib/guide.ts`에 `E2E_SCENARIOS`와 `PlaybookItem`이 이미 정의되어 있으므로, 신규 시나리오·플레이북은 이 구조를 우선 확장한다.
- 기존 E2E 스크립트:
  - `services/tests/e2e/phase2_e2e_smoke.sh` (회귀 스모크 게이트)
  - `services/tests/e2e/run_wave1_o2c_e2e.sh` / `wave1_o2c_e2e.py` (O2C E2E)

## 2. 핵심 도메인 불변 규칙

- **Single Source of Truth** — `mdm.items`, `mdm.partners`, `wms.warehouses`, `hrp.employees`·`departments`
- **불변 원장** — `erp.inventory_tx`, 확정 `erp.journal_entries`, `erp.audit_logs`는 `UPDATE`/`DELETE` 금지 (역분개/조정만 허용)
- **이중 상태머신 분리** — 문서 상태(`DRAFT` → `CONFIRMED` → `ISSUED` → `CLOSED`)와 결재 상태(`NONE` → `PENDING` → `APPROVED`/`REJECTED`) 분리
- **규제/세무 우선순위** — UDI는 `MFDS` 우선(`FDA`/`EU_MDR` 확장), 세무는 `KR_VAT_10` 우선
- **보안** — `ax-platform-web`의 `directAccessGrantsEnabled: false` 유지

## 3. E2E 점검 시나리오 축

| 축 | 점검 포인트 | 대표 화면·T-Code / API |
|---|---|---|
| 영업·수주 (O2C) | 견적→수주→출하지시→출고→송장, 가격 중복·할인 단조성, 채널별 분석 | `VA21`, `VA01`, `VK11`, `MCTA` |
| 생산·계획 (PP) | S&OP 예측/실적 편차, MRP 소요량, 작업지시 진척, 외주 정산, ECO, 실적 수율 | `MD61`, `MD04`, `CO01`, `ME2O`, `CC01` |
| 구매·자재 (P2P) | PR→PO 전환·결재, 공급사 가중평가, 수입통관 Landed Cost, 구매 지출/입고율 | `ME51N`, `ME31K`, `ME61`, `VX01`, `MCE1` |
| 품질·규제 (QM) | IQC/IPQC/OQC FPY·출처 매트릭스, NCR PPM, CAPA, UDI 만료경보, LOT 감사추적 | `QA01I/P`, `QM02`, `UD01`, `AUT10` |
| 물류·유통 (LE) | FIFO 대기열·음수재고 0, 이전경로·내부거래, 반품(RMA)·출하지시(SI) | `LE-001`, `VL10B`, `VA05L` |
| 재무·원가 (FI/CO) | 대차평형, 마감체크리스트, 자동분개, 감사준비도, 부가세 시뮬레이션, 원가차이 경보 | `FI-001`, `VF03`, `FI-018` |
| 다법인·운영·UX | 법인/사업장 격리 매트릭스, Outbox/DLQ, 채번·인박스, 10대 무결성 게이트, SmartGrid 인쇄/CSV | `OX02`, `SM30/SY-007`, `SmartGrid` |

## 4. 현재 알려진 검증 한계 (신뢰기준 체크용)

- `services/crates/ax-erp-api/src/batch17_gap.rs`의 `mm_prpo`(미전환 PR), `le_transfer`(`IN_TRANSIT`), `pp_sub`(미정산 외주) 항목은 건수만 집계하고 `pass: true` 고정 상태이므로, 실제 임계치 기반 실패 조건으로 보완할 필요가 있다.
- `erp.journal_entries`, `erp.cost_runs`, `erp.cost_variances`, `erp.contract_price_windows`는 현재 `0`건이므로 빈 상태 정상 응답만 검증된 상태다.
- 홈택스·관세청·은행 펌뱅킹 직접연계, 대량 부하·동시성 테스트, ITGC/SOX 공식 감사 테스트는 미검증 영역으로 구분 기록한다.
- 기존 untracked 파일(`ERP 개발가이드-Perpliexity.md`, `ERP_화면목록_ERD_스프린트계획.md`, `ERP_화면목록_ERD_스프린트계획.md:Zone.Identifier`, `prototype/.venv-codex.macos-bak/`, `prototype/frontend/pnpm-lock.yaml`)은 커밋하거나 삭제하지 않는다.
