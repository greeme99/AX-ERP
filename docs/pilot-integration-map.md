# AX-ERP Pilot 연계 설정 (MES / QMS / SCM 발행기)

모든 내부 이벤트 연동은 `X-Internal-Event-Secret` 공통 시크릿과 CloudEvents envelope(`id`, `type`, `source`, `time`, `data`)를 사용하며, ERP 측은 `erp.inbox_events`로 멱등 소비한다.

## 1. AX-MES (`:4000`) → AX-ERP (`:4020`)
- 구현 위치: `AX-MES/api/src/modules/work-order/work-order.service.ts` (`WorkOrderStatus.COMPLETED` 전이 시 fire-and-forget)
- 환경변수:
  ```bash
  ERP_MES_COMPLETION_URL="http://127.0.0.1:4020/api/v1/internal/events/mes-completion"
  INTERNAL_EVENT_SECRET="<공통시크릿>"
  ```

## 2. AX-QMS (`:4070`) → AX-ERP (`:4020`)
- 구현 위치: `AX-Platform/platform/apps/qms/src/common/outbox-relay.service.ts` (기존 `EVENT_RELAY_MAP` 멀티 타깃 지원 — 코드 수정 불필요)
- 환경변수:
  ```bash
  EVENT_RELAY_MAP='{"com.ax.qms.inspection.completed.v1":["http://127.0.0.1:4020/api/v1/internal/events/qms-inspection-completed"]}'
  INTERNAL_EVENT_SECRET="<공통시크릿>"
  ```

## 3. AX-SCM (`:4090`) → AX-ERP (`:4020`)
- 구현 위치: `AX-SCM/apps/api/src/sop/sop.controller.ts` (`POST /sop/approve` 시 `PPMRP_SOP_EVENT_URL`과 병렬 전달)
- 환경변수:
  ```bash
  ERP_SOP_EVENT_URL="http://127.0.0.1:4020/api/v1/internal/events/scm-sop-approved"
  INTERNAL_EVENT_SECRET="<공통시크릿>"
  ```
- 참고: ERP `scm-sop-approved` 소비자는 `data: { companyCode, items: [{ itemId, periodKey, forecastQty }] }` UUID 기반 페이로드를 기대하므로, 실운영 전환 시 MDM 품목 코드(`itemCode`)→UUID 매핑 어댑터를 중간에 두거나 `AX-SCM` 발행 payload에 `itemId`/`companyCode`를 포함시키면 완전 자동화된다.
