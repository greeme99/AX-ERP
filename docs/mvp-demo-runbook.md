# AX-ERP MVP (Week 6) 시연 런북

## 1. 사전 상태
- PostgreSQL `axedp` (`erp` 스키마 41개 테이블) + `seed_demo.sql` 적용 완료
- Keycloak `ax-enterprise` realm:
  - 브라우저 SSO용: `ax-platform-web` (`directAccessGrantsEnabled=false`, `aud=ax-erp-api`, `sub` mapper)
  - 자동 E2E/CLI용: `ax-erp-cli` (confidential, `directAccessGrantsEnabled=true`, `aud=ax-erp-api`, `sub` mapper)
- 백엔드: `ax-erp-api` (`:4020`, `AUTH_REQUIRED=true`, `KEYCLOAK_AUDIENCE="ax-erp-api"`) 및 `ax-erp-worker`

## 2. UI 실행 (B 독립 UI / A 통합 포털)
```bash
# B. AX-ERP 독립 MVP UI (http://localhost:5183)
python3 -m http.server 5183 --directory web
```
- `A` 통합 포털: `AX-Platform/platform/apps/all-in-one-portal/erp.html` (상단 네비게이션 `ERP 관제`)

## 3. 시연용 데모 데이터 적재 / 원복
```bash
# 적재 (company_code = 'DEMO', idempotent)
docker exec -i ax-postgres sh -c 'psql -U "$POSTGRES_USER" -d axedp -v ON_ERROR_STOP=1' < services/migrations/seed_demo.sql

# 원복 (DEMO 데이터만 삭제)
docker exec -i ax-postgres sh -c 'psql -U "$POSTGRES_USER" -d axedp -v ON_ERROR_STOP=1' < services/migrations/cleanup_demo.sql
```

## 4. AI Copilot 모드 전환 (무중단 계약 호환)
- 기본값: `COPILOT_MODE=rule-based-v1` (외부 API 키 불필요)
- Gemini 확장:
  ```bash
  COPILOT_MODE=gemini \
  GEMINI_API_KEY="<발급키>" \
  GEMINI_MODEL="gemini-2.5-flash" \
  /home/summm1/cargo-target/release/ax-erp-api
  ```
- 키 미설정 또는 API 오류 시 자동으로 `rule-based-v1`으로 폴백한다.

## 5. 전체 자동 회귀 게이트 (9/9)
```bash
./services/tests/e2e/phase2_e2e_smoke.sh
```
- 실 Keycloak RS256 JWT (`ax-erp-cli`), 전 도메인 트랜잭션/멱등성, MVP 대시보드/Trend/Copilot 검증 후 합성 데이터를 자동 정리한다.
