---
name: ax-erp-wave-cycle
description: AX-ERP 4종 벤치마킹(SAP S/4HANA·영림원 K-System Ace·더존 Amaranth 10·비젠트로 UniERP) 역공학 설계 + Grill-me 인터뷰 → 무중단 자율 구현·운영테스트·브라우저 검증 → README/GitHub 푸시/PR 점검까지 이어지는 표준 개발 사이클 스킬.
---

# AX-ERP Wave Cycle Skill

AX-ERP(`services/` Rust `:4020` + `apps/erp-web/` Next.js 15 `:5184` + PostgreSQL `axedp.erp`)에서 **설계 → 자율 구현/운영테스트 → 저장소 마무리**를 동일 품질 기준으로 반복 실행하기 위한 절차형 스킬이다.

## 공통 핵심 원칙 (모든 Wave 필수)

> "4종 벤치마킹(SAP S/4HANA · 더존 Amaranth 10 · 영림원 K-System Ace · 비젠트로 UniERP)을 그대로 모방하지 않고, **SAP의 데이터 정합성 + 영림원의 제조원가 로직 + 더존의 한국형 그리드 UX + 비젠트로의 웹 다법인 구조**를 하나의 경량 웹 ERP로 재조립한다."

- **Single Source of Truth**: 정본 데이터(`mdm.items`, `mdm.partners`, `wms.warehouses`, `hrp.employees`/`departments`) 유지
- **이벤트 디커플링**: 모듈 간 직접 DB 쓰기 금지, `outbox`/`inbox` + 멱등 키 사용
- **불변 원장**: `erp.inventory_tx`, 확정 `erp.journal_entries`, `erp.audit_logs`는 `UPDATE`/`DELETE` 금지 (역분개/조정만 허용)
- **이중 상태머신 분리**: 문서 상태(`DRAFT`→`CONFIRMED`→`ISSUED`→`CLOSED`)와 전자결재 상태(`NONE`→`PENDING`→`APPROVED`/`REJECTED`) 분리
- **규제/세무 우선순위**: UDI는 `MFDS` 우선(`FDA`/`EU_MDR` 확장 유지), 세무는 국내 `KR_VAT_10` 우선

---

## Stage 1. 4종 역공학 벤치마킹 설계 + Grill-me 인터뷰

1. **현재 기준선 확인**
   - `git log -n 5 --oneline` 및 `services/migrations/` 최신 번호 확인
   - 이미 완료된 Wave와 **중복되지 않는** 다음 하위단계(Delta) 격차만 도출
2. **Grill-me 4축 밀착 인터뷰 (`ask_question` 사용)**
   - **SAP 정합성**: 원장·마감·대사·결재·배치 통제 범위
   - **영림원 제조원가**: 배부 기준(`LABOR_HOUR` 기본)·차이분석·WIP·외주·수익성/COPQ 범위
   - **더존 한국형 그리드 UX**: `SmartGrid`, `TabbedObjectPage`, 정형 A4 출력(`PrintDocument`), 개인화/프리셋 범위
   - **비젠트로 웹 다법인**: `company_code`/`plant_code` 격리, 이전오더(`In-transit`), 내부거래(Intercompany), 연결/환산/RBAC 범위
3. **개발 계획 아티팩트 작성**
   - 경로: `<appDataDir>/brain/<conversation-id>/ax_erp_phaseN_plan.md`
   - 포함 항목: Grill-me 확정 요약, 채택/배제/Delta 매트릭스, Mermaid 워크플로우, Wave별 마이그레이션·API·UI·완료 기준(Exit Criteria)
   - 사용자에게 아티팩트 링크와 함께 실행 승인 요청 (재요약 금지)

---

## Stage 2. 무중단 자율 구현 · 운영테스트 · 완료 보고

사용자가 계획 실행을 승인하면 **중간 질문 없이** 아래 순서를 끝까지 수행한다.

1. **DB 마이그레이션**: `services/migrations/00XX_*.sql` 작성 및 `ax-postgres` `axedp` 적용 (`docker exec -i ax-postgres psql -v ON_ERROR_STOP=1 -U greeme -d axedp`)
2. **Rust 코어 API (`:4020`)**
   - 신규 모듈 분리(`services/crates/ax-erp-api/src/waves_*.rs`) 후 `main.rs`에 1줄 `merge`
   - `ensure_period_open()`(마감 기간 `HTTP 409`) 및 `write_audit_log()` 적용
   - `cargo test --workspace` + `cargo build --release -p ax-erp-api` (경고 0건 목표)
   - 실행 중인 `:4020` 프로세스 환경변수(`/proc/<pid>/environ`) 보존 재기동 및 `/health` `200` 확인
3. **Next.js 15 통합 UI (`:5184`)**
   - `apps/erp-web/src/`에 최소/외과적 수정 (`SmartGrid`, `TabbedObjectPage`, `PrintDocument`, `ListReport` 재사용)
   - `PATH="/home/summm1/.local/share/fnm/node-versions/v22.23.5/installation/bin:$PATH"` 적용 후 `npm run typecheck && npm run build`
   - `:5184` 서버 재기동 및 `Ready` 확인
4. **운영 테스트 & 검증**
   - 전체 회귀 게이트: `./services/tests/e2e/phase2_e2e_smoke.sh` → **`ALL 10/10 CHECKS PASSED`**
   - 신규 Wave 실운영 시나리오 스크립트 실행 (`ax-erp-cli` 임시 Keycloak 사용자 발급 → 모든 신규 API 실호출/수학 검증 → 종료 시 `finally`에서 DB·Keycloak 임시 데이터 완전 삭제)
   - 브라우저 서브에이전트로 `:5184` 신규 화면 렌더링·버튼·콘솔 에러 0건·네트워크 오류 0건 검증
5. **커밋·푸시 및 단일 완료 보고**
   - 변경된 파일만 명시적으로 `git add` → `git commit` → `git push origin main`
   - Wave별 구현 표, 테스트 결과, 커밋 해시만 간결하게 보고 (미완료/주의 사항이 있으면 숨기지 않고 명시)

---

## Stage 3. 저장소 마무리 · README 업데이트 · PR 점검/병합

1. **README 최신화**: `README.md`의 마이그레이션 범위, 테이블 수, Wave 목록, 테스트 기준(`cargo test` / E2E 게이트), 실행 명령을 실제 상태와 일치시켜 커밋·푸시
2. **브랜치·오픈 PR 점검**: `git branch -a` 및 `gh pr list --state open --json number,title,headRefName,baseRefName,mergeable,isDraft` 실행
3. **병합 안전 원칙**
   - `Draft` 상태이거나 `main` 핵심 파일(`services/crates/ax-erp-api/src/main.rs`, `erp-domain/src/lib.rs`)을 건드리는 스택 PR은 **임의 강제 병합 금지**
   - 충돌/회귀 위험 없는 PR만 병합하고, 보류 PR은 이유와 선택지(레거시만 병합 / 리베이스 후 검증 병합 / Draft 유지)를 명확히 보고

## 실수 방지 체크리스트

- `edit_file`에서 중복 매칭되는 짧은 문자열(`Ok(Json(...))` 등) 대신 충분한 주변 컨텍스트를 사용한다.
- `ax-erp-api`의 `Actor` 필드는 `subject`가 아니라 `actor_id`다.
- `ax-platform-web`의 `directAccessGrantsEnabled: false` 설정은 유지하고, 자동 E2E에는 `ax-erp-cli` confidential 클라이언트를 사용한다.
- `prototype/.venv-codex.macos-bak/`, `prototype/frontend/pnpm-lock.yaml` 등 기존 untracked 파일은 커밋/삭제하지 않는다.
- 한국어 답변 문장 끝에는 콜론(`:`)을 쓰지 않는다.
