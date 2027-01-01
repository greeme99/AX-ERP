# AX-ERP

AX-ERP는 전자제조기업용 전사적 자원관리(ERP)의 **정식 Rust 코어(`services/`)**, **Next.js 15 통합 웹 UI(`apps/erp-web/`, `:5184`)**, MVP 정적 UI(`web/`), 설계 명세(v1~v5), 그리고 레퍼런스 프로토타입(`prototype/`)을 포함하는 저장소다.

**아키텍처 원칙**: `SAP S/4HANA` 데이터 정합성 + `영림원 K-System Ace` 제조원가 로직 + `더존 Amaranth 10` 한국형 그리드 UX + `비젠트로 UniERP` 웹 다법인 구조를 경량 웹 ERP로 재조립했다.

## 구성

| 영역 | 경로 | 설명 |
|---|---|---|
| **Rust ERP Core API** | `services/crates/ax-erp-api` | Axum 0.7 + sqlx 0.8 + PostgreSQL `axedp.erp` (`:4020`, `0001`~`0034` 마이그레이션, 82 tables) |
| **Next.js 15 통합 웹 UI** | `apps/erp-web` | 9대 영역 전체 메뉴, 전채널 수주, `SmartGrid`, `TabbedObjectPage`, `사용자 가이드`, PKCE SSO + `refresh_token` 자동 갱신 (`:5184`) |
| **Outbox Relay Worker** | `services/crates/ax-erp-worker` | CloudEvents `1.0` 멀티 라우팅(`WMS`/`EIS`/`CRM`/`Archive`), 재시도 및 DLQ |
| **공통 / 도메인 / 동기화** | `services/crates/{erp-core,erp-domain,erp-master-sync}` | Keycloak RS256 JWKS(`aud=ax-erp-api`, `sub`), 동적 채번(`{SEQ:N}`), MDM/WMS/CRM 멱등 동기화 |
| **MVP 독립 정적 UI** | `web/` | 경량 HTML/JS/CSS Control Tower & AI Copilot 데모 뷰 |
| **레퍼런스 프로토타입** | `prototype/` | FastAPI + React + PostgreSQL (`erp_proto`, `:5183` 기능 비교 기준) |

## 구현 완료 범위

### 1. 코어 도메인 & 마이그레이션 (`0001`~`0034`)
- **Wave 1 O2C & 전채널 수주 (`0012`)**: 고객·수주(`B2B_CRM`, `B2B_PRM`, `B2C`, `ONLINE`, `D2C`)·출하지시·WMS 출고소비(멱등)·송장/AR/매출인식
- **Phase 2 코어 (`0002`~`0011`)**: Procurement(MM), Inventory/LOT·Serial(FIFO), Production/MRP(MES 대사), Quality(QMS/SPC `Cp·Cpk`/CAPA), FI/CO(복식부기/시산표/AR·AP/`KR_VAT_10`), Engineering(BOM/ECO), SCM(예측/MAPE/S&OP), `MFDS` 우선 UDI/Genealogy, 환율·가격정책·원가 실행
- **Wave A — SAP 데이터 정합성 (`0013`)**: `erp.audit_logs`(`before/after JSON`), `erp.fiscal_period_closes` 유니크 잠금, `ensure_period_open()`(`HTTP 409`), `SY-007` 감사로그 / `FI-007` 월말마감 UI
- **Wave B — 비젠트로 다법인·거점 이전 (`0014`)**: `erp.transfer_orders`(`PLANNED` → `IN_TRANSIT` → `RECEIVED`, `inventory_tx` 쌍둥이 기장), `KRW` 환산 연결 시산표(`LE-002`, `FI-008`)
- **Wave C — 영림원 제조원가 (`0015`)**: `erp.cost_std`, `cost_allocations`(기본 배부기준 **`LABOR_HOUR`**), `cost_variances`(단가·수량·총 차이분석, `FI-004`)
- **Wave D — 더존 한국형 그리드 UX**: 공통 `SmartGrid.tsx`(`Enter`/`Tab`/방향키 이동, 인라인 편집, **Excel 다중행 `Ctrl+V` 붙여넣기**, 일괄 인쇄/저장) — `SD-001` · `MM-001` · `FI-001` 적용
- **Wave E — 자동분개·다단계 결재선 (`0016`)**: `posting_rules`(`GR`/`GI`/`PROD_COMPLETE`/`COST_VAR`, `dryRun` 지원) + 금액 조건별 1~3단계 `approval_lines`(`SY-001`, `FI-001`)
- **Wave F — 실투입·WIP·외주 (`0017`)**: `GET /costing/labor-hours`, 기말 재공품(`wip_valuations`), 외주 사급·유상(`subcontract_orders`, `PP-008`)
- **Wave G — 탭형 상세 & 정형 인쇄**: 4탭 `TabbedObjectPage.tsx`(헤더 요약 · 전체 필드 · 결재선·이력 · 감사이력) + `@media print` A4 출력 규칙
- **Wave H — 외화평가 & 권한 매트릭스**: `GET /finance/fx-revaluation`(`FI-010`), `GET /system/rbac-matrix`(`SY-005`)
- **Wave I — 3-Way Matching & 배치 모니터 (`0018`)**: `PO↔GR↔IV` 허용오차(`±2%`) 대사(`MATCHED`/`HOLD_PRICE`/`HOLD_QTY`/`HOLD_BOTH`), `SY-002` 배치·스케줄 모니터(`SM37`)
- **Wave J — 2단계 원가배부 · 공헌이익 · COPQ**: `POST /costing/allocate-2stage`(보조→제조→품목, 잔여 보정 오차 `0`), `GET /finance/profitability`(`FI-018`), `GET /quality/copq`(`QM-015`)
- **Wave K — 정형 A4 문서 & 프리셋**: `PrintDocument.tsx`(`거래명세서` · `발주서` · `회계전표` · `CoA 성적서`), `ListReport` `localStorage` 검색/필터 프리셋 저장·불러오기
- **Wave L — 내부거래 페어링 & 리콜 시뮬레이션 (`0019`)**: `POST /logistics/intercompany`(`SO-IC-*` + `PO-IC-*` 동시 생성), `POST /quality/recall-simulate`(`QM-012` LOT 역추적)
- **P58~P68 — 출하 LOT FIFO 예약 & MES mTLS 연계 (`0020`~`0022`)**: `shipment_line_lot_reservations`, `mes_shipment_outbox_evidence`, `mes_shipment_line_links` (mTLS 릴레이·멱등 예약·Hold 게이트)
- **Wave M — 예약/MES 대사 · AR/AP 반제 · 마감 체크리스트 (`0023`)**: `GET /logistics/reservation-reconcile`, `GET/POST /finance/clearing`(`OPEN`→`PARTIAL`→`CLEARED`/DB `PAID`), `GET/POST /finance/closing-checklist`(`FI-007`)
- **Wave N — BOM 다단계 원가 Roll-up · 월별 수불 원장**: `POST /costing/bom-rollup`(재귀 전개·순환 방어·`apply` 반영), `GET /inventory/monthly-ledger`(기초+입고−출고=기말)
- **Wave O — 출하 LOT 예약/MES 콘솔 UI & 그리드 CSV**: `LE-001` 정합성 대사 콘솔(`ReservationMesConsole`) + `SmartGrid.tsx` 원클릭 CSV 내보내기
- **Wave P — 내부거래 제거분개 · 국내 부가세 집계표 (`0024`)**: `GET/POST /finance/ic-elimination`(`ic_eliminations`, 중복 방지 `409`), `GET /finance/vat-return`(`KR_VAT_10` 매출·매입·납부예상)
- **Wave Q — 고정자산 마스터 · 정액법 감가상각 (`0025`)**: `GET/POST /hr/assets`(`fixed_assets`), `POST /finance/depreciation-run`(`dryRun` 분개 미리보기, 중복 기간 `409`)
- **Wave R — 손익분기점(BEP) · 부문별 손익계산서**: `POST /finance/bep-analysis`(공헌이익률·BEP·MOS), `GET /finance/segment-pl`(매출−변동비−상각비)
- **Wave S — 경영 KPI 드릴다운 · 단축키 치트시트(`?`)**: 대시보드 KPI 카드 클릭 → 메뉴 자동 이동, 전역 `?` 단축키 도움말 모달
- **Wave T — MFDS UDI 라벨 발행 이력 · 감사패키지 Export (`0026`)**: `GET/POST /quality/udi-labels`(`MFDS` 기본, `FDA`/`EU_MDR` 확장), `GET /system/audit-bundle`(단일 JSON 다운로드)
- **Wave U — 은행 입출금 대사 (`0027`)**: `GET/POST /finance/bank-tx`(`FF67`, `OPEN` AR/AP 자동 매칭 후보 제시), `POST /finance/bank-match`(중복 매칭 `409`)
- **Wave V — 원자재 PPV · 표준원가 개정 시뮬레이터**: `GET /costing/ppv`, `POST /costing/std-revise-simulate`(단가 변동률·연간 영향액)
- **Wave W — 컬럼 개인화 · 알림센터 읽음/보류 (`0028`)**: `ListReport` 컬럼 표시/숨김(`localStorage`), `GET/POST /dashboard/alert-states`(`ACK`/`SNOOZE`)
- **Wave X — 내부거래 잔액 대사 · 연결 현금흐름 요약**: `GET /finance/ic-reconcile`, `GET /finance/consolidated-cashflow`
- **Wave Y — 고객 여신한도 차단 게이트 (`0029`)**: `GET/POST /sales/credit-limits`, `POST /sales/credit-check`(`ALLOWED`/`BLOCKED`)
- **Wave Z — 부서별 예산 대 실적 집행률 통제 (`0029`)**: `GET/POST /finance/budgets`, `POST /finance/budget-check`
- **Wave AA — 다중 행 체크박스 일괄 액션 바**: `ListReport.tsx` `bulkActions` opt-in 지원
- **Wave AB — HS Code·원산지 마스터 · 통관 체크리스트 (`0030`)**: `GET/POST /logistics/hs-codes`(`LE-003`)
- **Wave AC — 계약·단가 유효기간 관리 (`0031`)**: `GET/POST /sales/contract-prices`(`ACTIVE`/`EXPIRING_SOON`/`EXPIRED`)
- **Wave AD — 장기체화 재고 연령 · 평가충당금 추정**: `GET /inventory/aging-allowance`(0~30 / 31~90 / 90일+ 구간)
- **Wave AE — `:4020` 상태 배지 · `SmartGrid` 합계 바**: 상단 실시간 헬스 배지 + 숫자 컬럼 자동 합계 푸터
- **Wave AF — 다법인 환율 변동 민감도 시뮬레이터**: `POST /finance/fx-sensitivity`(`±5%`/`±10%` KRW 손익)
- **Wave AG — 전표 기간 이월 검증**: `GET /finance/carry-forward-check`(차대 균형·미결 AR/AP·이월 준비)
- **Wave AH — 원가 마감 검증 0원 대사**: `GET /costing/close-verify`(원가·배부·차이 대사)
- **Wave AI — 헤더 단축키 안내 배지(`?`)**: `? 단축키` 클릭으로 치트시트 모달 즉시 호출
- **Wave AJ — 중요 마스터 접근 이력 (`0032`)**: `GET/POST /system/access-logs`(`master_access_logs`)
- **Wave AK — 기준정보 변경 요청 승인 큐 (`0033`)**: `GET/POST /system/change-requests`, `POST .../decide`
- **Wave AL — 설비·금형 상각비 작업장 배부 · 가동률**: `POST /costing/equipment-allocate`
- **Wave AM — `SmartGrid` 행 복제/초기화 · `ListReport` `#` 행 번호**: 일괄 편집·조회 UX 보강
- **Wave AN — 거점별 세금코드 매핑 마스터 (`0033`)**: `GET/POST /finance/tax-codes`(`KR_VAT_10` 우선)
- **Wave AO — 채번 규칙(`code_rules`) 정합성 자가진단**: `GET /system/code-rules-check`
- **Wave AP — 공정별 수율(`Yield%`) · 스크랩 손실 집계**: `GET /production/yield-scrap`
- **Wave AQ — 대시보드 30초 자동 새로고침 토글**: 상단 `AutoRefreshToggle` (ON/OFF)
- **Wave AR — 외부 연계 Outbox 지연/DLQ 모니터**: `GET /system/outbox-health`
- **Wave AS — Outbox DLQ 재발행 복구**: `POST /system/outbox-dlq-retry`
- **Wave AT — 재고 회전율 · 안전재고 일수(DOS)**: `GET /inventory/turnover-dos`
- **Wave AU — `ListReport` 원클릭 초기화**: 필터·컬럼·행번호·프리셋 일괄 리셋
- **Wave AV — 다법인 연결 감사 요약 리포트**: `GET /system/consolidated-audit`
- **Wave AW — 문서번호 채번 미리보기**: `GET /system/code-rules-preview`(비파괴 다음 시퀀스)
- **Wave AX — 품목별 매출총이익률(GM%) 분석**: `GET /finance/gross-margin`
- **Wave AY — 대시보드 경영 KPI 요약 CSV**: `주요 KPI` 상단 `KPI CSV` 다운로드
- **Wave AZ — 해외 거점 세금코드 기본 시드 (`KR`/`US`/`JP`/`VN`)**: `POST /finance/tax-codes/seed-defaults` (**Wave A~AZ 완주**)
- **Ops Wave 1 — 운영 고도화 (`0034`)**: Outbox DLQ 개별 콘솔(`GET/DELETE /system/outbox-dlq`, `POST .../retry`), 월별 KPI 스냅샷·전월 대비 증감(`GET/POST /finance/kpi-snapshots`), 알림 벨 → 알림센터 바로가기, [ops_check.sh](scripts/ops_check.sh) 원클릭 진단
- **Ops Wave 2 — 운영 고도화 (`0035`)**: 일일 정합성 점검 이력(`GET/POST /system/integrity-checks`), 원가·수익성 이상 징후 탐지(`GET /finance/cost-anomalies`), 법인별 운영 헬스 비교(`GET /system/company-health`), CSV 내보내기, [ops_backup.sh](scripts/ops_backup.sh) 스키마 백업
- **Ops Wave 3 — 운영 고도화 (`0036`)**: 마감 기간 재오픈 요청/승인 통제(`GET/POST /finance/period-reopen-requests`, `POST .../decide`), 공정 스크랩 임계치 경보(`GET /production/scrap-alerts`, `POST .../rule`), 대시보드 `OpsSummaryCard`(`GET /system/ops-summary`), [ops_sso_check.sh](scripts/ops_sso_check.sh) · [ops_restore_test.sh](scripts/ops_restore_test.sh)
- **Ops Wave 4 — 운영 고도화 (`0037`)**: 정합성 점검 `findings` 드릴다운·조치 완료(`POST /system/integrity-checks/:id/resolve`), 최근 6개월 KPI 스냅샷 추이(`GET /finance/kpi-snapshots/trend`), 상단 벨 통합 운영 경보(`GET /system/ops-alerts`), [ops_daily_all.sh](scripts/ops_daily_all.sh) 일일 통합 검증
- **Ops Wave 5 — 운영 고도화**: 감사로그 다중 필터 검색(`GET /system/audit-logs/search`), 표준원가 미등록/0원 품목 검출(`GET /finance/missing-std-costs`), 대시보드 `OpsSummaryCard` 딥링크 이동, [ops.cron.example](deploy/ops.cron.example), `ops_check.sh` 디스크 여유 공간 점검
- **Ops Wave 6 — 운영 고도화 (`0038`)**: Outbox DLQ 선택 재발행/일괄 폐기(`POST /system/outbox-dlq/bulk-retry`, `bulk-discard`), 원가 이상 징후 ACK 메모·미확인 필터(`POST /finance/cost-anomalies/:id/ack`), 벨 경보 바로가기·활성 탭 동기화, `ops_daily_all.sh` JSON 리포트 저장
- **Ops Wave 7 — 운영 고도화 (`0039`)**: 마감 기간 재오픈 중복 `PENDING` 차단(`409`)·취소(`POST .../cancel`), 표준원가 일괄 초안 등록(`POST /finance/missing-std-costs/seed-drafts`), 단일 진단(`GET /system/runtime-status`), [ops_cleanup.sh](scripts/ops_cleanup.sh), 상단 `<nav>` 활성 탭 즉시 동기화
- **Ops Wave 8 — 운영 고도화**: 감사로그 `before/after` JSON 상세 모달(`GET /system/audit-logs/:id`), 법인 간 월별 KPI 스냅샷 비교(`GET /finance/kpi-snapshots/compare`), `⚙` 설정 팝오버 `runtime-status` 실시간 요약, `ops_daily_all.sh` cleanup 자동 연동
- **Ops Wave 9 — 운영 고도화**: Outbox DLQ 단건 `payload` 상세 모달(`GET /system/outbox-dlq/:id`), 원가 이상 징후 ACK 해제(`DELETE /finance/cost-anomalies/:id/ack`), [ops_selftest.sh](scripts/ops_selftest.sh) 스크립트 자가점검, 주간 `ops_cleanup.sh` cron 추가
- **Ops Wave 10 — 운영 고도화 (`0040`)**: 정합성 점검 미조치 24h+ 에스컬레이션(`GET /system/integrity-checks/escalations`), 공정 스크랩 경보 원인 메모(`POST /production/scrap-alerts/:orderId/note`), 감사로그/DLQ 모달 JSON 복사 버튼, `ops_daily_all.sh` `ops_selftest` 연동
- **Ops Wave 11 — 운영 고도화**: Outbox DLQ 유형별 적체 집계(`GET /system/outbox-dlq/summary`), 표준원가 `baseCost` 입력 UI, `시스템 > 감사로그` 빠른 이동 앵커 바, `ops_daily_all.sh` `erp_tables`·`disk_pct` 기록 및 `GET /system/ops-status`
- **Ops Wave 12 — 운영 고도화**: 정합성 점검 `미조치만` 필터, 원가 이상 징후 `periodKey` 필터, 모달 JSON `"복사됨 ✓"` 피드백, `ops_check.sh` PostgreSQL/Keycloak 헬스 추가
- **Ops Wave 13 — 운영 고도화**: 재오픈 이력 CSV, 표준원가 미등록 품목유형 필터, `OpsSummaryCard` 점검 시각 툴팁, `시스템 > 감사로그` `↑ 맨 위로` 버튼
- **Ops Wave 14 — 운영 고도화**: `AuditLogSearchPanel` `actorSub` 입력 필터, `KpiSnapshotPanel` CSV, `재무·원가 > 월말마감` 빠른 이동 앵커 바, `ops_selftest.sh` cron 점검, `ops_daily_all.sh` `git_head` 기록
- **Ops Wave 15 — 운영 고도화**: DLQ 유형별 배지 클릭 필터링 토글, `MissingStdCostPanel` CSV 필터 반영, `월말마감` `↑ 맨 위로` 버튼, `ops_check.sh` 무토큰 `401` fail-closed 확인
- **Ops Wave 16 — 운영 고도화**: `PeriodReopenPanel` 상태 필터 드롭다운, 원가 이상 징후 `ACK 해제` 툴팁, `감사로그` 앵커 바 DLQ 건수 배지, `ops_selftest.sh` 문서 존재 점검
- **Ops Wave 17 — 운영 고도화**: `AuditLogSearchPanel` `초기화` 버튼, `MissingStdCostPanel` 건수 배지(`N / M건`), `OpsSummaryCard` Outbox 대기 주의 색상
- **Ops Wave 18 — 운영 고도화**: `PeriodReopenPanel` CSV 상태 필터 반영, `ScrapAlertPanel` 초과 건수 배지, `월말마감` 앵커 바 `재오픈` 대기 배지
- **Ops Wave 19 — 운영 고도화**: `AuditLogSearchPanel` 조회 건수 배지, `CostAnomalyPanel` `초기화`·CSV 기간 파일명, `CompanyHealthPanel` 최근 점검 시각 툴팁
- **Ops Wave 20 — 마일스톤 마감**: DLQ `전체 선택` 체크박스, `KpiSnapshotPanel` 건수 배지, `AuditLogSearchPanel` PK/실행자 전체값 툴팁, `Ops Wave 1~20` 문서 총정리
- **Ops Wave 21 — 운영 고도화**: 정합성 `Findings 복사`·`"복사됨 ✓"`, `KpiComparePanel` AR/AP 비율 막대, `제조원가` 빠른 이동 앵커 바
- **Ops Wave 22 — 운영 고도화**: `AuditLogSearchPanel` 모달 메타 요약 줄, `CostAnomalyPanel` 건수 배지, `제조원가` `↑ 맨 위로` 버튼, `kcadm :8081` FAQ
- **Ops Wave 23 — 운영 고도화**: `PeriodReopenPanel` `사유 검색...` 필터, `ScrapAlertPanel` CSV 임계치 파일명, `CompanyHealthPanel` 법인 수 배지 (총 **87개 테이블**)
- **Ops Wave 24 — 운영 고도화**: `KpiTrendPanel` `N개월` 배지·CSV, `ops_daily_all.sh` `dlq_count` 기록, `ScrapAlertPanel` `메모 있음만` 필터·유무 배지, `OutboxDlqConsolePanel` 건수 배지·필터 초기화, `CompanyHealthPanel` `Outbox 대기`/`DLQ` 합계 배지
- **Ops Wave 25 — 마일스톤 마감**: `IntegrityCheckPanel` 건수 배지·미조치 CSV 파일명, `MissingStdCostPanel` 품목코드/품목명 검색 필터, `KpiComparePanel` 법인 수 배지·AR/AP 막대 hover 금액 툴팁, `Ops Wave 1~25` 문서 총정리
- **Ops Wave 26 — 운영 고도화**: `KpiSnapshotPanel` `새로고침`·빈 CSV 비활성화, `MissingStdCostPanel` `초기화` 버튼, `AuditLogSearchPanel` 기간 CSV 파일명·빈 CSV 비활성화, `ops_daily_all.sh` `api_health_code` 기록
- **Ops Wave 27 — 운영 고도화**: `IntegrityCheck`·`CompanyHealth`·`CostAnomaly`·`PeriodReopen`·`ScrapAlert`·`KpiCompare` 빈 결과 `CSV` 비활성화 통일, `ScrapAlertPanel` `새로고침` 버튼 추가
- **Ops Wave 28 — 운영 고도화**: `ops_daily_all.sh` `api_count`/`worker_count` 기록, `KpiTrendPanel` AR·AP·총원가 막대 툴팁, `PeriodReopenPanel` 필터 `초기화` 버튼, DLQ·감사로그 상세 모달 `Escape` 키 닫기
- **Ops Wave 29 — 운영 고도화**: `ops_daily_all.sh` `keycloak_code` 기록, `ScrapAlertPanel` 필터 `초기화` 버튼, `KpiTrendPanel` 색상 범례 점 표시, `IntegrityCheckPanel` 선택 상세 `Escape` 키 닫기
- **Ops Wave 30 — 마일스톤 마감**: `ops_daily_all.sh` `web_code` 기록(`api_health_code`·`web_code`·`keycloak_code`·`api_count`·`worker_count`·`erp_tables`·`dlq_count`·`disk_pct` 완성), `KpiComparePanel` AR/AP 색상 범례 점 표시, `OutboxDlqConsolePanel` `선택 해제` 버튼, `Ops Wave 1~30` 문서 총정리
- **Ops Wave 31 — 안전장치 강화**: DLQ 단건 폐기·표준원가 일괄 초안 등록·마감 재오픈 반려/취소 `window.confirm` 확인창 추가, `ops_daily_all.sh` `auth_401_code` 기록
- **Ops Wave 32 — 운영 알림·관측 강화**: `ops_daily_all.sh` 선택적 실패 알림 웹훅(`OPS_WEBHOOK_URL`) 및 `duration_sec` 기록, DLQ 단건 재발행·마감 재오픈 승인 `window.confirm` 추가
- **Ops Wave 33 — 크론 템플릿·DLQ 조기경고**: `ops.cron.example`·`cutover-runbook.md`에 `OPS_WEBHOOK_URL`·`DLQ_WARN_MAX` 안내, `ops_daily_all.sh` DLQ 임계치 경고 로그, DLQ 일괄 재발행 `window.confirm` 추가
- **Ops Wave 34 — 백업·DB 관측 강화**: `ops_daily_all.sh` `pg_status`·`latest_backup_bytes` 기록 및 `DLQ_WARN_MAX` 초과 웹훅 `WARNING` 알림, `IntegrityCheckPanel` 조치 완료 `window.confirm` 추가
- **Ops Wave 35 — 마일스톤 마감**: `ops.cron.example` 보존 정책(`KEEP_LOGS`·`KEEP_BACKUPS`)·`DISK_WARN_MAX` 템플릿, `ops_daily_all.sh` 디스크 조기 경고 로그, `KpiSnapshotPanel` 저장 `window.confirm`, `Ops Wave 1~35` 문서 총정리
- **Ops Wave 36 — 운영 고도화**: `ops_daily_all.sh` 디스크 경고 웹훅 `WARNING` 알림, `ScrapAlertPanel` 임계치 저장 `window.confirm`, `AuditLogSearchPanel` 행 클릭 상세 보기 툴팁
- **Ops Wave 37 — 운영 고도화**: `ops_daily_all.sh` `latest_backup_file` 기록, `CostAnomalyPanel` `ACK 해제` `window.confirm`, `IntegrityCheckPanel` 행 클릭 툴팁
- **Ops Wave 38 — 운영 고도화**: `ops_daily_all.sh` `outbox_pending_count` 기록, `ScrapAlertPanel` 메모 버튼 툴팁, `CostAnomalyPanel` `ACK` `window.confirm` 추가
- **Ops Wave 39 — 운영 고도화**: `ops_daily_all.sh` `tax_codes_count`·`pending_cr_count`·`kpi_snapshots_count` 기록(`ops_check.sh` 완전 일치), `MissingStdCostPanel` `일괄 초안 등록`·`OutboxDlqConsolePanel` `상세` 툴팁
- **Ops Wave 40 — 마일스톤 마감**: `ops_daily_all.sh` `pending_reopen_count` 기록, `ScrapAlertPanel` 임계치 범위 툴팁, `OutboxDlqConsolePanel` 일괄 재발행/폐기 툴팁, `Ops Wave 1~40` 문서 총정리
- **Ops Wave 41 — 운영 요약 CLI**: [ops_summary.sh](scripts/ops_summary.sh) 최신 일일 점검 리포트 1줄 요약 CLI 추가 및 `ops_selftest.sh` 등록
- **Ops Wave 42 — 운영 요약 추이 확장**: `ops_summary.sh [COUNT]` 최근 N개 리포트 연속 출력 지원
- **Ops Wave 43 — 웹훅 사전 테스트 CLI**: [ops_notify_test.sh](scripts/ops_notify_test.sh) (`--dry-run` 지원) 추가 및 `ops_selftest.sh` 등록
- **Ops Wave 44 — 요약 연동·런북 최신화**: `ops_daily_all.sh` 종료 시 `ops_summary.sh 1` 1줄 요약 자동 출력, `cutover-runbook.md` 신규 CLI 사용법 반영

### 운영 스크립트 (9종)

| 스크립트 | 역할 |
|---|---|
| [ops_check.sh](scripts/ops_check.sh) | `:4020`/`:5184`/Worker/`ax-postgres`/Keycloak `:8081`/디스크/DB 건수 점검 |
| [ops_sso_check.sh](scripts/ops_sso_check.sh) | Keycloak discovery·`ax-platform-web` redirect/CORS/보안·PKCE `/auth` 점검 |
| [ops_backup.sh](scripts/ops_backup.sh) | `erp` 스키마 gzip 백업 (`backups/`, 최신 7개 보관) |
| [ops_restore_test.sh](scripts/ops_restore_test.sh) | 최신 백업 `gzip -t` 무결성 검사 및 임시 DB 복원 드라이런 |
| [ops_cleanup.sh](scripts/ops_cleanup.sh) | 오래된 `logs/`(14개)·`backups/`(7개) 자동 정리 |
| [ops_selftest.sh](scripts/ops_selftest.sh) | 운영 스크립트 9종 문법(`bash -n`)·실행권한 자가점검 |
| [ops_daily_all.sh](scripts/ops_daily_all.sh) | 위 점검 일괄 실행 + `logs/ops_daily_*.json` 리포트 + 1줄 요약 자동 출력 |
| [ops_summary.sh](scripts/ops_summary.sh) | 최신 일일 점검 리포트 1줄 요약 및 최근 N건 추이 조회 (`[COUNT=1]`) |
| [ops_notify_test.sh](scripts/ops_notify_test.sh) | `OPS_WEBHOOK_URL` 웹훅 연동 사전 테스트 (`--dry-run` 지원) |

### 2. Next.js 15 통합 UI (`apps/erp-web`, `:5184`)
- **9대 영역 전체 메뉴**: 대시보드 · 영업·수주 · 생산·계획 · 구매·자재 · 품질·규제 · 물류·유통 · 재무·원가 · 인사·총무(`hrp.employees`/`departments` 연동) · 시스템
- **공통 기능**: 법인/사업장/회계기간 Context 전환 자동 재조회, `T-Code` 검색(`Ctrl+K`) 및 보이기/숨기기 토글, `최근 접속 메뉴`, `☆ MY` 즐겨찾기, `사용자 가이드`(`E2E 시나리오` · `Playbook` · `사용설명서` 탭), `SY-004` CSV 데이터 이관 도구, `QM-011` 역추적 조회

### 3. MDM · 유관 시스템 데이터 동기화
- `erp.item_references`(42), `erp.warehouse_references`(4), `erp.customers`(6), `erp.vendors`(6), `erp.bom_items`(19)
- `erp.eco_requests`(10, PLM), `erp.production_orders`(14, DEMO+MES), `erp.production_results`(33, MES), `erp.quality_inspections`(10, DEMO/QMS+MES), `erp.inspection_standards`(5, QMS), `erp.capa_actions`(10, QMS), `erp.sales_quotes`(5, CRM), `erp.sales_returns`(5, CRM)

## 사용자 가이드

상단 `사용자 가이드` 버튼에서 **E2E 시나리오 · Playbook · 사용설명서** 3탭을 본다(`STD-UI-10`). 플레이북 체크 진도는 로그인 계정에 저장한다(`GET/PATCH /api/v1/me/playbook-progress`).

- 진도 저장 API와 마이그레이션(`0045_playbook_progress.sql`)은 `AX-Platform` 저장소의 `services/ax-erp`에 있다.

## 빠른 시작 및 검증

```bash
# 1. Rust 빌드 및 단위 테스트 (27/27)
cd services
cargo test --workspace

# 2. API 기동 (:4020)
DATABASE_URL="postgresql://greeme:CHANGE_ME@127.0.0.1:15432/axedp" \
AUTH_REQUIRED=true \
KEYCLOAK_ISSUER="http://127.0.0.1:8081/realms/ax-enterprise" \
KEYCLOAK_AUDIENCE="ax-erp-api" \
cargo run --release --bin ax-erp-api

# 3. Next.js 15 통합 웹 UI (:5184)
cd apps/erp-web
npm run typecheck && npm run build
npx next start -H 127.0.0.1 -p 5184

# 4. 전체 자동 회귀 E2E 게이트 (10/10, confidential ax-erp-cli 클라이언트)
./services/tests/e2e/phase2_e2e_smoke.sh
```

> `DEMO` 6개월 시드 적재/원복은 `services/migrations/seed_demo.sql` 및 `cleanup_demo.sql`을 사용한다.

## 주요 문서

- [docs/rust-migration-plan.md](docs/rust-migration-plan.md) — Rust 표준화 전환 계획 및 도메인 로드맵
- [docs/enterprise-erp-implementation-plan.md](docs/enterprise-erp-implementation-plan.md) — 엔터프라이즈 ERP 구현 계획
- [docs/e2e-scenarios-by-division.md](docs/e2e-scenarios-by-division.md) — 사업부문별 E2E 시나리오 북
- [docs/mvp-demo-runbook.md](docs/mvp-demo-runbook.md) — Week 6 MVP 시연 런북 및 Gemini Copilot 전환
- [docs/pilot-integration-map.md](docs/pilot-integration-map.md) — Pilot 단계 `AX-MES`/`AX-QMS`/`AX-SCM` 발행기 연계 설정
- [docs/pilot-operations-guide.md](docs/pilot-operations-guide.md) — 파일럿 운영 가이드
- [docs/cutover-runbook.md](docs/cutover-runbook.md) — `:4020` 전환(Cutover) 및 롤백 절차
- [services/README.md](services/README.md) — Rust 워크스페이스 상세 환경변수
- [prototype/README.md](prototype/README.md) — 레퍼런스 프로토타입 실행 가이드
