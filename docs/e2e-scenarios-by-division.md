# AX-ERP 사업부문별 E2E 시나리오

대상 환경은 Next.js UI(`http://127.0.0.1:5183`), Rust API(`http://127.0.0.1:4020`), PostgreSQL(`axedp.erp`, `DEMO` 시드 포함), Keycloak(`http://127.0.0.1:8081/realms/ax-enterprise`)이다.

## 1. 대시보드 (경영/관제)
- 시나리오 — GNB `AX-ERP` + `ERP HQ` 배지, 법인/공장/회계기간 Context Switcher, `AX-EP` 이동 버튼, 알림 배지, CEO KPI 8종, 월별 매출/재고 Trend, AI Copilot 질의(`매출 현황 알려줘`) 응답 확인.
- 기대 결과 — 수치 정상 표시, `DEMO` 기준 누적 매출 `114,001,000`, supply risk `MEDIUM`, Copilot `[SALES · rule-based-v1]` 응답.

## 2. 영업·수주 (Sales)
- 시나리오 — 수주 목록 조회(`GET /api/v1/sales-orders`), 견적 목록 조회(`GET /api/v1/sales-quotes`), 반품(RMA) 목록 조회(`GET /api/v1/sales-returns`), 가격정책(`GET /api/v1/sales/price-policies`), 행 클릭 시 Object Page 상세 열기.
- 기대 결과 — 각 List Report 필터 검색 및 문서 상태 배지 표시.

## 3. 생산·계획 (Production / MRP)
- 시나리오 — 생산오더 목록(`GET /api/v1/production-orders`), MRP 부족자재(`GET /api/v1/production/mrp`), 생산 Control Tower 양품률·상태 분포, 재작업 목록(`GET /api/v1/production/reworks`).
- 기대 결과 — `DEMO-MO-000001`(부분완료), `DEMO-MO-000002`(완료), MRP 부족 품목 1건(`70 EA`) 표시.

## 4. 구매·자재 (Procurement / Inventory)
- 시나리오 — 발주 목록(`GET /api/v1/purchase-orders`), 구매요청(`GET /api/v1/purchase-requests`), 공급업체 평가(`GET /api/v1/vendor-evaluations`), 재고/LOT 목록(`GET /api/v1/inventory`, `GET /api/v1/lots`).
- 기대 결과 — 납기 지연 `DEMO-PO-000001` 확인, 창고/SKU/LOT 정합성 확인.

## 5. 품질·규제 (Quality / UDI / Genealogy)
- 시나리오 — 품질 검사 목록(`GET /api/v1/quality/inspections`), CAPA 목록(`GET /api/v1/quality/capa`), UDI 기록(`GET /api/v1/trace/udi`), 계보 역추적(`GET /api/v1/trace/genealogy/:ref_key`).
- 기대 결과 — `DEMO-QI-000003`(`FAIL`) 및 `DEMO-CAPA-000001`(`OPEN`) 확인, UDI 기본 규제 `MFDS` 표시.

## 6. 재무·원가 (FI/CO)
- 시나리오 — 시산표(`GET /api/v1/finance/trial-balance`), 국내 부가세 집계(`GET /api/v1/finance/vat-summary`), 환율(`GET /api/v1/finance/exchange-rates`), 원가 실행(`GET /api/v1/costing/runs`).
- 기대 결과 — `KR_VAT_10` 매출세액/매입세액/납부예상세액 및 계정과목 7종 표시.

## 7. 시스템 (Approval / I/F Monitor / MDM)
- 시나리오 — 결재 대기 목록(`GET /api/v1/approvals`), Outbox 모니터(`GET /api/v1/if-monitor/outbox`), Inbox 모니터(`GET /api/v1/if-monitor/inbox`), MDM Snapshot(`GET /api/v1/mdm/snapshot`).
- 기대 결과 — 문서 상태와 결재 상태 분리 표시, `pending`/`published`/`dlq` 카운트 확인.
