# AX-ERP 엔터프라이즈 메뉴·기능 구현 계획

벤치마킹 가이드(SAP Fiori 패턴 · 영림원 제조원가 · 더존 그리드 UX · 비젠트로 다법인)와 플랫폼 표준 규칙집(`AX-EP-STD-001 v1.7`)을 통합 반영한 실행 계획이다.

## 1. 기준선 및 준수 규칙 (`AX-EP-STD-001`)

- **백엔드(`STD-ARC-10`, `STD-ARC-12`)**: Rust 2021 + Axum 0.7 + SQLx 0.8 + 중앙 PostgreSQL(`axedp.erp`, `:4020`).
- **프런트엔드(`STD-ARC-01`, `STD-UI-00~09`)**: Next.js LTS + React 19 + TypeScript strict + Tailwind(`:5183`)로 고도화하고 `ax-common.js`를 단일 로드한다.
  - 3단 구조(GNB 60px `#111b3d`, 메뉴 탭바 52px `#1b2a57` / 활성 `#1976d2`, 접이식·폭조절 사이드바 `#1b2a57`).
  - `AX-EP` 이동 버튼, 최근 접속 메뉴 5개, 집 아이콘 홈, 공지·알람 센터, 단일 테마 설정(설정 메뉴 내부).
- **다법인·사업장 스코프(`STD-ARC-11`)**: `company_code`(기본 `AX`), `plant_code`(기본 `P01`)를 전 트랜잭션 테이블과 API 응답에 강제한다.
- **마스터 정합성(`STD-ARC-13`)**: MDM/WMS/MES/HRP/QMS SSOT 소유권을 침범하지 않으며 `X-Internal-Event-Secret`, `event_id` 멱등, 이중키 Upsert, `NOOP_STALE` 단조 버전 가드, `/api/v1/mdm/snapshot` Pull 부트스트랩을 준수한다.
- **전표·결재·재고 불변식**
  - 전표 상태(`document_status`)와 결재 상태(`approval_status`) 컬럼을 반드시 분리한다.
  - 재고 수불은 이벤트 소싱(`erp.inventory_tx`)으로 기록하고 정합성은 수불 합계로 검증한다.
  - 월마감 이후 전표는 소급 수정을 차단하고 역분개(reversal) 전표만 허용한다.

## 2. 데이터 모델 압축안 (현재 `axedp.erp` 45테이블 기준 매핑)

| 분류 | 가이드 원칙 | 현재 반영 완료 | 추가/보강 대상 |
|---|---|---|---|
| 마스터 7종 | Item, BOM, Routing, Partner, Warehouse, Price, Code | `item_references`, `bom_items`, `customers`, `vendors`, `warehouse_references`, `code_rules` | `price_policies`(고객/품목/통화 단가), `routing_refs`(MES 연계), `exchange_rates`(다통화 3종) |
| 전표 5종 | Order, Production Order, Inventory Tx, Journal, Approval | `sales_quotes`, `sales_orders`, `sales_returns`, `purchase_requests`, `purchase_orders`, `goods_receipts`, `production_orders`, `inventory_tx`, `journal_entries`, `ar_entries`, `ap_entries` | `approval_requests`(결재 상태머신 분리), `journal_entries.reverses_entry_id`(역분개) |
| 추적 3종 | Lot/Serial, Genealogy, Quality Result | `lots`, `lot_consumptions`, `serial_numbers`, `quality_inspections`, `capa_actions` | `genealogy_links`(완제품 시리얼 ↔ 투입 LOT/MO/검사 역추적), `udi_records`(UDI-DI/PI 라벨 메타) |

> 전 테이블 공통 확장 컬럼으로 `plant_code` 기본 `'P01'`(다사업장 격리) 및 `approval_status` 분리를 additive 마이그레이션으로 적용한다.

## 3. 메뉴 구조 (역할 기반 7대 최상위 + SoR 소유권 경계)

| 최상위 메뉴 | 2Depth 하위 메뉴 | SoR 경계 및 연계 방식 |
|---|---|---|
| **대시보드** | 역할별 홈 / 경영 KPI / 알림·할일 / AI Copilot | `AX-ERP` 집계(`/dashboard/*`, `/pilot/*`, `/copilot/*`) |
| **영업·수주** | 견적 / 수주 / 납품지시 / 출하·송장 / 반품(RMA) / 가격정책 / 고객마스터 / EDI·고객포털 | `AX-ERP` 정본, 거래처는 `MDM` 동기화, 리드/기회는 `AX-CRM` 연계 |
| **생산·계획** | S&OP / 수요예측 / MRP / 작업지시 / 외주(사급·유상) / 재작업 / 공정진행 조회 | `AX-ERP` 오더/원가 정본, 현장실적은 `AX-MES` 연동, MPS/APS는 `AX-FPnMRP` 연계 |
| **구매·자재** | 구매요청(PR) / 발주(PO) / 입고 / 재고·수불 / 창고이동 / 재고실사 / 공급업체 평가 / 안전재고 | `AX-ERP` 수불/PO 정본, 창고·로케이션은 `AX-WMS` SSOT |
| **품질·규제** | 수입·공정·출하 검사조회 / 부적합(NCR)·CAPA / **Genealogy(역추적)** / UDI·라벨 / 성적서 / 감사추적 | 검사·불량 정본은 `AX-QMS`, `AX-ERP`는 시리얼 계보·출하차단·UDI 메타 보유 |
| **물류·유통** | 거점 재고 / 법인간 이전(Transfer) / 관세·원산지 / 운송·선적 / 반품·RMA | 실행은 `AX-WMS`, 회계·통관·법인간 정산은 `AX-ERP` |
| **재무·원가** | 전표 / 역분개 / 매출·매입 / 부가세·전자세금계산서 / 제조원가(표준·실제) / 월말마감 / 연결결산 / 환율·다통화 | `AX-ERP` 정본 (`STD-ARC-12` `axedp.erp`) |
| **시스템** | 마스터 조회 / 전자결재·워크플로우 / 권한·역할 / I/F 모니터(Outbox/Inbox/DLQ) / 코드·채번 / 감사로그 | 인증은 `Keycloak`, 조직·사원은 `AX-HRP` 연동 |

## 4. 화면 패턴 표준 (바이브코딩 최적화 3종)

1. **List Report**: 상단 기본값 필터 + 고정 컬럼·합계행 그리드 + 일괄 액션 + 엑셀 업/다운로드.
2. **Object Page**: 헤더(문서·결재 상태 배지 분리, 색+아이콘+텍스트 3중 표기) + 탭(개요/라인/계보·이력/첨부/승인). 신규 생성도 Object Page로 통일.
3. **Dashboard / Worklist**: 역할별 승인 대기·납기 지연·자재 부족·검사 대기·DLQ 알림 큐.
- 공통 Shell: 상단 `법인(company_code) / 공장(plant_code) / 회계기간` Context Switcher, `Cmd+K` 전역 검색, 우측 슬라이드 패널(관련 전표 점프).

## 5. 단계별 구현 스프린트

| 단계 | 범위 | 검증 기준 |
|---|---|---|
| **Sprint 1 (기반)** | `0009_context_and_approval.sql` (`plant_code`, `approval_status`, `approval_requests`, `journal_entries.reverses_entry_id`, `NOOP_STALE` 버전 컬럼) + Context Switcher API 스코프 강제 | 교차 법인 접근 `403` 차단, 결재/전표 상태 분리 단위 테스트 통과 |
| **Sprint 2 (추적성·규제)** | `0010_genealogy_udi.sql` (`genealogy_links`, `udi_records`) + 완제품 시리얼 ↔ 투입 LOT/MO/검사 역추적 API + 마이너스 재고 차단 옵션 | 역추적 트리 3단계 조회 및 음수 재고 차단 테스트 통과 |
| **Sprint 3 (재무·원가·다통화)** | `0011_costing_multicurrency.sql` (`exchange_rates`, `price_policies`, `cost_runs`) + 월마감 역분개 API + 표준/실제원가 배부(공정별) 기초 + 부가세 집계 | 마감 기간 수정 차단 및 역분개 차대변 일치 검증 |
| **Sprint 4 (Next.js UI 전환)** | `STD-ARC-01`·`STD-UI-00~09` 준수 Next.js 앱(`:5183`), `ax-common.js` 로드, Context Switcher, List Report / Object Page 공통 컴포넌트 3종 + 핵심 6개 메뉴 화면 | `tsc --noEmit` / `next build` 통과, PKCE SSO 무입력 진입 확인 |
| **Sprint 5 (통합·연계)** | `AX-ERP` I/F 모니터(Outbox/Inbox/DLQ 재처리 API·화면), `AX-MES`/`AX-QMS`/`AX-SCM` 실연동 및 `/api/v1/mdm/snapshot` Pull 부트스트랩 | `verify-master-sync.sh` 및 E2E 게이트 전 항목 PASS |

## 6. 착수 전 확인 필요 사항

1. **의료기기 UDI 시장 범위**: 미국 FDA / EU MDR / 국내 MFDS 중 우선 대응 대상.
2. **해외 법인 회계·세무 범위**: 베트남·멕시코·브라질 현지 전자세금계산서 연동 여부(MVP/1차에서는 국내 부가세·연결환산 기준 우선 권장).
3. **고객사 EDI 포맷**: 삼성·LG 납품 스케줄/EDI 문서 입수 일정.
4. **프런트엔드 전환 시점**: 현 정적 `web/`을 유지한 채 Sprint 4에서 Next.js(`:5183`)로 교체할지 여부.
