# AX-ERP `:4020` / `:5184` Rust 전환 (Cutover) 런북

> 대상: `ax-erp-api` (`:4020`), `ax-erp-worker` (Outbox/MES mTLS 릴레이), `apps/erp-web` (Next.js 15 `:5184`)
> 전제: 중앙 PostgreSQL `axedp` (`erp` 스키마, **`0001`–`0040` 마이그레이션 · `87개 테이블`**), Keycloak(`ax-enterprise`, `:8081`), `AX-WMS`(`:4030`)

## 1. 사전 확인 (Wave A~AZ · Ops Wave 1~40 완주 기준)
1. **스키마 및 정본 데이터 확인**:
   - `erp` 스키마 `87개 테이블` (`0001`–`0040`) 적용 완료 여부 확인
   - 기본 세금코드 4개국(`KR_VAT_10`, `US_SALES_8`, `JP_CT_10`, `VN_VAT_8`) 시드 확인 (`POST /api/v1/finance/tax-codes/seed-defaults?companyCode=AX`)
   - 필요 시 `DEMO` 6개월 시드 정리 (`services/migrations/cleanup_demo.sql`)
2. **보안 설정 확인 (`:4020`)**:
   - `AUTH_REQUIRED=true`
   - `KEYCLOAK_ISSUER=http://127.0.0.1:8081/realms/ax-enterprise`
   - `KEYCLOAK_AUDIENCE=ax-erp-api`
   - `ax-platform-web`의 `directAccessGrantsEnabled: false` 유지, `redirectUris`/`webOrigins`에 `http://127.0.0.1:5184`·`http://localhost:5184` 포함 (자동 E2E는 `ax-erp-cli` 사용)
3. **자동 검증 게이트 통과**:
   ```bash
   cd services && cargo test --workspace            # 27/27 PASS
   ./services/tests/e2e/phase2_e2e_smoke.sh         # ALL 10/10 CHECKS PASSED
   ./scripts/ops_daily_all.sh                       # DAILY OPS ALL: OK (check + sso + backup + restore)
   ```

## 2. 운영 스크립트 (Ops Wave 1~40 · `ops_daily_all.sh` 리포트에 `pg_status`·`latest_backup_file`·`latest_backup_bytes`·`duration_sec`·`api_health_code`·`auth_401_code`·`web_code`·`keycloak_code`·`api_count`·`worker_count`·`outbox_pending_count`·`dlq_count`·`tax_codes_count`·`pending_cr_count`·`pending_reopen_count`·`kpi_snapshots_count` 포함)

- 선택 환경변수: `OPS_WEBHOOK_URL`(실패/DLQ 경고 JSON 알림 POST), `DLQ_WARN_MAX`(기본 `5`), `DISK_WARN_MAX`(기본 `80`%), `KEEP_LOGS`(기본 `14`), `KEEP_BACKUPS`(기본 `7`)
- 추가 CLI 도구: `./scripts/ops_summary.sh [COUNT=1]`(최근 리포트 1줄 요약/추이 조회), `./scripts/ops_notify_test.sh [--dry-run]`(웹훅 연동 사전 테스트)
- `scripts/ops_check.sh` — `:4020`/`:5184`/`ax-postgres`/Keycloak `:8081`/디스크 헬스, `ax-erp-api`/`ax-erp-worker` 프로세스, `erp` 스키마 핵심 건수 확인
- `scripts/ops_sso_check.sh` — Keycloak discovery, `ax-platform-web` redirect/CORS/보안 설정, PKCE `/auth` 점검
- `scripts/ops_backup.sh` — `erp` 스키마 gzip 백업 (`backups/axedp_erp_*.sql.gz`, 최신 7개 보관)
- `scripts/ops_restore_test.sh` — 최신 백업 `gzip -t` 무결성 검사 및 임시 DB 복원 드라이런
- `scripts/ops_cleanup.sh` — 오래된 `logs/`(14개)·`backups/`(7개) 자동 정리
- `scripts/ops_selftest.sh` — 운영 스크립트 7종 문법·실행권한 자가점검
- `scripts/ops_daily_all.sh` — 위 6개 스크립트 일괄 실행 + `logs/ops_daily_*.json` 수치 리포트(`erp_tables`·`disk_pct` 포함)

## 2. `:4020` · `ax-erp-worker` · `:5184` 기동 및 전환
1. `ax-erp-api` (`:4020`) 및 최신 `ax-erp-worker` 릴리스 바이너리 기동
   - `ax-erp-worker`에 MES mTLS 실운영 릴레이가 필요한 경우 `MES_SHIPMENT_INSTRUCTION_URL`, `MES_SHIPMENT_RESERVATION_URL`, `MES_SHIPMENT_INSTRUCTION_MTLS_IDENTITY_FILE`, `MES_SHIPMENT_INSTRUCTION_MTLS_CA_FILE` 주입
2. `apps/erp-web` (`:5184`) 프로덕션 빌드·기동 (`npm run typecheck && npm run build`)
3. 헬스 및 대사 확인:
   - `GET http://127.0.0.1:4020/health` → `200`
   - `GET /api/v1/system/outbox-health` → `dlq` 확인 (필요 시 `POST /api/v1/system/outbox-dlq-retry`)
   - `GET /api/v1/system/consolidated-audit` → 감사·마감·변경요청·접근로그 지표 확인
4. `:5184` 검증 완료 후 레거시 `:5183` 프로토타입 종료

## 3. 운영 트러블슈팅 FAQ
- **장시간 유휴 후 HTTP 401 발생 시**: `apps/erp-web/src/lib/api.ts`가 `refreshAccessToken()`으로 자동 갱신 및 1회 재시도하며, 리프레시 토큰까지 만료된 경우 우측 상단 `SSO 로그인`을 다시 클릭한다.
- **`SSO 로그인` 시 `Invalid parameter: redirect_uri` 발생 시**: `./scripts/ops_sso_check.sh`를 실행해 Keycloak `ax-platform-web`의 `redirectUris`/`webOrigins`에 `:5184`가 포함되어 있는지 확인한다.
- **`kcadm` 세션 만료 시**: 컨테이너 내부 Keycloak은 `:8081` 포트이므로 `kcadm.sh config credentials --server http://127.0.0.1:8081 ...`로 재로그인한다(`ops_sso_check.sh`에 반영됨).
- **Outbox DLQ 적체 확인/복구**: `시스템 > 감사로그`의 `Outbox DLQ 개별 이벤트 운영 콘솔`에서 `상세`(payload 확인) 후 단건/선택 재발행 또는 폐기를 수행한다.
- **운영 스크립트 일괄 점검**: `./scripts/ops_daily_all.sh` (`selftest` + `check` + `sso` + `backup` + `restore_test` + `cleanup` + JSON 리포트).

## 4. 즉시 롤백 절차
- `0001`–`0033` 마이그레이션은 기존 원장과 파괴적 충돌이 없도록 설계되었으므로, `ax-erp-api`/`ax-erp-worker` 종료 후 이전 릴리스 바이너리(또는 레거시 서비스)를 `:4020`으로 재기동하면 즉시 복구된다.
