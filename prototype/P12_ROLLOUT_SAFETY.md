# P12 운영 전환 안전 E2E

P11 main 기준, 실제 ERP 운영계/DB/전표를 수정하지 않았다.

## 현장 케이스

| 상황 | 통제 |
|---|---|
| 기존 ERP DB가 Alembic 0010/0011로 추적됨 | 알려진 기준 스키마 검사 후 0012까지 additive upgrade. 기업/품목/재고/사용자와 완료실적 원문 보존. 재기동 시 seed 중복 없음. |
| 운영 DB에 데이터는 있지만 Alembic 추적 없음 | 자동 stamp head 금지. 미확인 기준 버전 추론/초기화 금지. 기동 차단 및 백업·실스키마·버전 검토 필요. |
| stamp head 또는 잘못된 이전 이행으로 핵심 테이블/컬럼/고유키 누락 | MES 연계 핵심 스키마 fail-closed; 이행 이전 현재 revision이 보장하는 핵심 테이블 검사. 0011 inbox 누락이면 0012로 advance하지 않음. 부분 unique 인덱스는 전역 멱등 키가 아님. |
| 기존 토큰을 가진 생산담당자/관리자 역할 회수, 계정 비활성 | MES receipt 목록·대사 상세·제출/승인/반려에서 현재 DB 활성/역할과 JWT 역할 교집합 확인. 권한 없음 403. 다른 일반 ERP endpoint의 JWT 정책은 변경하지 않음. |
| 승인과 역할 회수 동시 발생 | SQLite IMMEDIATE 및 PostgreSQL 테이블 잠금으로 현재 권한 검증과 결정 커밋을 직렬화. 미커밋 역할 회수 완료 이후 승인 403, 이력/재고 증감 없음. |

미추적 DB는 기존 운영자의 사전 승인, 백업 및 실제 스키마 비교, 적합한 Alembic 기준 확인이 선행되어야 한다. 자동 reset은 폐기 가능한 새 테스트 DB를 명시적으로 생성하는 방식으로 대체. 운영·실데이터 DB에서 테스트나 임의 stamp를 실행하지 않는다.

## 재현
실제 새로운 loopback PostgreSQL에 이름 erp_e2e, 합성 키와 `P12_E2E=1`, `P11_E2E=1` 설정. `python scripts/p12_rollout_postgres_e2e.py prepare`로 0010→0011→0012 신규 이행 검증, ERP를 127.0.0.1:58000에서 기동하여 `python scripts/seed_p11_contract_e2e.py`, `python scripts/p12_rollout_postgres_e2e.py verify_http` 순서. GitHub Actions postgres:16 서비스에서도 독립 검증하도록 구성. 기존 MES API·ERP 화면 교차 회귀는 P11 가이드 참조.

검증: 신규/기존 ERP pytest 196/196, 기존 MES API 74/74, ERP Chromium 7/7, 실제 ERP PostgreSQL 이행 2/2 및 현재 권한 HTTP 4/4, ERP·MES build 성공. 실제 운영 DB 접근 없음. 운영 환경 baseline 검증 및 별도 승인/배포 필요.
