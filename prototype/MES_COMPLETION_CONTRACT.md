# AX-MES ↔ AX-ERP 완료실적 계약 v1 (P9)

## 안전 경계
- 실제 전송은 MES 작업지시 상태 COMPLETED 전이 1회, ERP 연계 오더만 대상으로 한다. 공정 보고 이벤트는 그대로 유지하되 ERP 재고 전표와 구분한다.
- 새 HTTP 수신: POST /api/integrations/mes/work-order-completed, CloudEvents 1.0, source /domains/mes, type com.ax.mes.work-order.completed.v1.
- ERP와 MES의 독립 ID를 숫자로 강제 치환하지 않는다. ERP external_no ↔ MES erpOrderNo, itemCode, unit 검증(불일치 보류). 최종공정 good/defect 수량은 소수 문자열(15,3), 업무일·완료시각·LOT·계획수량을 원문 보관한다.
- ERP_MES_COMPLETION_KEY(최소 32자, 고유 회전 키)와 MES ERP_EVENT_API_KEY를 안전한 환경 설정에 같은 값으로 주입한다. 공개 데모 키 금지. 운영은 HTTPS 사내 경로/API 게이트웨이 사용.
- DB migration 0011은 신규 수신함만 추가한다. 기존 ERP DB는 0010 이상 Alembic 추적 상태 및 백업 확인 후 이행한다. 이전 비추적 DB는 현재 init_db의 자동 stamp head가 신규 테이블을 만들지 않으므로 자동 기동 전에 관리자 검토/수동 기준 버전 확인 필요.
- ACK {status: RECEIVED 또는 DUPLICATE,eventId,reviewStatus}는 원문 수신함 트랜잭션 커밋 뒤 반환한다. 같은 event id/본문은 재전송 성공, 다른 본문 또는 다른 event id로 같은 MES WO는 409. ERP 수신함 조회 GET /api/integrations/mes/completions (생산/관리자 역할).
- reviewStatus: PENDING_RECONCILIATION, ERP_ORDER_UNMAPPED, ITEM_UOM_MISMATCH, OUTPUT_UNVERIFIED, PERIOD_CLOSED, ERP_ORDER_CLOSED, QUANTITY_REVIEW. 수신 시점의 상태이며 재검토 시 최신 기준정보 별도 확인.
- 수신함 적재는 재고/LOT/FI 전표 승인 아님. **자동 장부 반영 및 ERP PO/WO 완료 금지**. 양품 부족·불량·부분생산 시 기존 오더 상태나 재고는 바뀌지 않음.
- 기존 /mes/production-result는 추적 없는 직접 전표 Mock이므로 기본 410. 폐기 가능한 데모에서만 ERP_ENABLE_LEGACY_MES_MOCK=true (simulate_mes_wms.py 사용 시에도 명시적 서버 옵션 필요). 운영 키/DB에서 활성화하지 않는다.

## 운영 전 남은 의사결정
ERP WO/공장/창고/LOT 매핑, BOM 버전 및 자재출고 SoR, 부분실적/불량·재작업·품질 승인, 회계/생산 마감 동시 통제 및 경정/취소 전표. 현업 합의 후 별도 승인·대사 UI/원장 트랜잭션을 구현한다. 재시도 시 기존 완료 실적과 충돌하는 이벤트를 자동 새 전표로 전환하지 않는다.

## 검증
test_mes_completion_contract.py: 수신/동일 재전송/본문 충돌/WO 중복 및 재고·LOT·실적 무변경, RBAC, 인증키, 수량·type 검증, 미매핑·최종공정 Skip·마감, legacy mock 차단. 전체 pytest 회귀 및 양 앱 PostgreSQL/HTTP 연계 검증은 AX-MES P9 문서에 기록.

ERP 연동 로그(/integrations)에서 MES 완료실적 대사 테이블, 계획/양품/불량/LOT/업무일/수신 시 대사 상태 및 새로고침을 제공한다. 생산·관리자 조회 전용; 권한 부족·빈 데이터·조회 실패를 분리 표시한다. 실제 운영 전표 생성 버튼은 제공하지 않는다.

2026-12-24 로컬 검증: pytest 162/162, React production build 통과, 실제 분리 PostgreSQL FastAPI + MES Nest HTTP 수신/중복재전송 통과. Chromium 생산 역할 대사 목록 (10/7/1, 대사 대기, 새로고침 1건), 영업 역할 미노출 2/2. 운영 DB/환경 변경 없음.

## P10 수동 대사 플레이북

1. 생산담당은 연동 로그(/integrations)에서 수신 행의 **대사 검토**를 연다. 수신 시 상태는 당시 기록이다. 검토 갱신으로 현재 이력과 후보를 다시 읽는다.
2. 오더와 실물 라벨을 대조하고 WO·공정·공장·완제품 창고 조합을 선택한다. 예를 들어 계획 10 EA, 양품 9, 불량 1은 검토 가능하다. 7과 1처럼 부분 실적이면 보류한다. 사유에 확인 근거를 적고 검토 제출한다.
3. 별도 관리자가 이력과 실물을 확인한다. 창고 오선택은 사유와 함께 반려한다. 생산담당은 다시 선택해 재제출한다. 승인 시점에 마감되었거나 후보가 바뀌었다면 갱신 후 반려한다. 409는 다른 사용자의 처리 여부와 ERP 상태를 먼저 확인한다.
4. **대사 승인(전표 미반영)** 으로 종료한다. 재고·LOT·생산실적·회계 및 오더 상태에 쓰지 않는다. 승인 후 경정, 재작업, 품질 판정, 재고 원천 시스템과 전표 정책은 별도 합의한다.

GET /api/integrations/mes/review?event_id=… 는 이력과 현재 후보를 반환한다. 같은 경로 POST에 event_id, revision(최초 0), action, reason을 보낸다. SUBMITTED에만 선택한 mapping 객체 전체를 포함한다. APPROVED와 REJECTED는 제출 스냅샷을 사용한다. 이력은 0012 mes_review에 추가하며 P9 원문과 ACK는 유지한다.

v1은 최종 공정 상태만 전달한다. ERP 공정 코드 일치 및 MES 공장·창고의 자동 식별은 지원하지 않는다. 단일 OPEN WO와 IN_PROGRESS 오더, 공장 지정 FG 품목, 같은 공장의 FG 창고, 미사용 LOT, 기존 생산실적 없음이 필요하다. 다중 WO, 공장 미지정 품목과 기존 LOT는 보류한다. 제출·승인된 WO와 LOT는 중복 선택할 수 없다. PostgreSQL은 짧은 트랜잭션에서 대사 쓰기를 직렬화하고 참조 테이블에 SHARE 잠금을 건다. 운영 전 경합 측정이 필요하다.

격리 DB 브라우저 검증 시 P9-OUTPUT 외에 P10-UI 오더(공장 1, 신규 FG 품목 EA, 10, IN_PROGRESS, 단일 OPEN WO)와 동일 번호의 완료 이벤트(9+1, 신규 LOT)를 준비한다. P10_REVIEW=1 로 scripts/test_mes_completion_browser.cjs를 실행한다. 매 실행마다 새 합성 DB를 사용한다.
