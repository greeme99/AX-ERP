# AX-ERP Pilot 운영 및 Key User 가이드

기준 문서: [5.7_Pilot_구축_계획.md](../5.7_Pilot_구축_계획.md)

## 1. 권한 매핑 (Keycloak `ax-enterprise`)
| 역할 | 대상 | 주요 권한 |
|---|---|---|
| `erp:operator` | 영업/구매/생산/자재 실무자 | 수주/발주/생산오더/입고/검사/시리얼/견적/반품/PR 등록 |
| `erp:supervisor` | 팀장/관리자 | 발주 승인, 생산오더 확정(RELEASE), ECO 승인/반려, 반품/PR 승인, 기간 마감, 분개/AR·AP 처리 |
| `erp:admin` / `platform:admin` | 시스템 운영자 | 전 기능 접근 및 긴급 조치 |

## 2. Pilot 실시간 모니터링 API
- 통합 이상 알림: `GET /api/v1/pilot/alerts` (SCM 자재부족, 납기지연 PO, 품질 `FAIL`/`HOLD`, LOT 불일치, MES 대사 대기)
- Pilot KPI 집계: `GET /api/v1/pilot/kpi` (`dataAccuracyPct`, `activeRiskCount`, `openCapaCount`, `qualityFailCount`, `inconsistentLotCount`, `pendingMesReviews`)
- 경영/관제 대시보드: `/api/v1/dashboard/{executive,scm-control-tower,production-control-tower,inventory,trends}`
- AI Daily Briefing: `GET /api/v1/copilot/briefing` / `POST /api/v1/copilot/ask`

## 3. Hypercare 일일 점검 체크리스트
1. `GET /api/v1/health` → `200` 확인
2. `GET /api/v1/pilot/kpi` → `dataAccuracyPct`, `inconsistentLotCount` 점검
3. `GET /api/v1/pilot/alerts` → `HIGH` 알림(품질 이상 / 자재 부족 / LOT 불일치) 담당자 배정
4. `erp.outbox` 적체(`published_at IS NULL`) 및 DLQ(`archived_at IS NOT NULL`) 건수 점검
5. `./services/tests/e2e/phase2_e2e_smoke.sh` → **10/10 PASS** 유지

## 4. Exit Criteria 대조표
| 기준 | 현황 |
|---|---|
| 주요 업무 정상 처리 | Wave 1 + Phase 2 + Enterprise 1차 (`45 tables`, E2E 10/10) |
| Critical Issue 0건 | 단위 24/24, `ax-platform-web` PKCE + `ax-erp-cli` 분리 완료 |
| 품질 이상 알림 / AI Daily Briefing | `/api/v1/pilot/alerts`, `/api/v1/copilot/briefing` 제공 완료 |
| 사용자 만족도 80점+ / 경영진 확산 승인 | 실사용 3개월 운영 후 측정 대상 |
