# 단계별 상세 절차 (Antigravity · AX-ERP)

## 1. 범위·환경 파악
- 화면·메뉴 목록: `apps/erp-web/src/lib/menu.ts`의 `DOMAIN_MENUS`에서 기계적으로 추출한다. 라우트 파일이 늘어난 경우 `apps/erp-web/src/app/**/page.tsx`도 함께 확인한다.
- 기능·API 목록: `services/crates/ax-erp-api/src/main.rs`에 `merge`된 모듈(`waves_*.rs`, `ops_wave*.rs`, `batch*_gap.rs`)과 `README.md`를 대조해 "문서나 API에는 있는데 화면 진입점이 없는 기능"을 표시한다.
- 실행 환경 확인:
  - Backend: `ax-erp-api` (`http://127.0.0.1:4020/health` `200`, 미인증 보호 라우트 `401`)
  - Frontend: `apps/erp-web` (`http://127.0.0.1:5184`)
  - DB: `ax-postgres` (`axedp`, `erp` 스키마)
  - Auth: `ax-keycloak` (`http://127.0.0.1:8081`, realm `ax-enterprise`, 자동 테스트 전용 `ax-erp-cli`)
- 기존 점검 문서·열린 PR·untracked 파일을 먼저 확인해 중복 작업을 피한다.

## 2. E2E·UI/UX 점검
- 기능 영역별로 "입력 → 실행 → 결과 확인 → 내보내기/인쇄" 흐름을 끝까지 점검한다.
- `browser` 서브에이전트로 실제 화면 렌더링, 콘솔 에러, 네트워크 4xx/5xx, 버튼 동작을 확인한다. 로그인 차단 상태라면 화면이 호출하는 API 요청을 `ax-erp-cli` 임시 계정으로 그대로 재현하고, UI 시각 확인은 "미검증(로그인 필요)"으로 구분 기록한다.
- 점검 기준:
  - 막히는 흐름, 영어/원시 오류 메시지, 경고 없는 데이터 손실
  - 연결 안 된 기능(컴포넌트·API는 있으나 메뉴 진입점 없음)
  - 기본값 부적절, 빈 상태(0건) 안내 부족, 되돌릴 수 없는 작업 확인창 누락
  - 접근성(레이블·키보드 단축키·대비)
- 분류: **즉시**(흐름 단절·데이터 손실·500 에러) / **단기**(숨은 기능·우회 흐름·0건 테이블만 검증) / **중기**(완성도·유지보수).
- 각 항목에 근거(`파일:줄`, 요청·응답 코드, SQL 결과)를 붙이고 "재현"과 "코드 근거"를 구분한다.

## 3. 보완 PR/커밋
- 버그마다 재현 → 최소 수정 → 회귀 검증(`typecheck`, `next build`, `cargo build --release -p ax-erp-api`, 라이브 API 호출) 순으로 진행한다.
- UI 문구는 한국어로 명확하게 쓰고, 오류 메시지에는 사용자가 할 다음 행동을 함께 안내한다.
- 공유 민감 파일(잠금 파일, DB 마이그레이션, CI·배포·설치 스크립트)은 사용자 승인 없이 변경하지 않는다.
- PR 본문은 `templates.md`의 `Before / After / How / 검증 / 남은 제한` 양식을 사용한다.

## 4. 데모 데이터
- 각 화면을 열자마자 의미 있는 결과가 보이도록 정본(`mdm`, `wms`, `mes`, `plm`, `qms`, `crm`)과 연계된 기본 데이터를 유지한다.
- `0`건 테이블(예: `erp.journal_entries`, `erp.cost_runs`, `erp.cost_variances`, `erp.contract_price_windows`)은 정상·예외 시나리오 데이터가 없으면 "빈 상태 정상 응답만 검증됨"으로 솔직하게 기록한다.
- CSV 내보내기/불러오기 기능이 있으면 헤더·한글·수식 주입 방지를 확인한다.

## 5. 시나리오 북
- `apps/erp-web/src/lib/guide.ts`의 `E2E_SCENARIOS`와 문서(`docs/` 또는 아티팩트)를 영역별 표로 정리한다.
- 열: `ID · 영역 · 화면 경로 · 절차 · 데이터 · 기대 결과 · 실제 결과 · 상태(통과/수정됨/미확인)`.
- 발견된 이슈와 조치 내역은 플레이북이 아니라 별도 절이나 점검 보고서로 분리한다.

## 6. 플레이북
- 독자는 현장 실무자다. 사례 하나는 현장 질문 하나에 대응한다.
- 필드: 질문 · 화면(메뉴 경로, 클릭 시 이동) · 테스트 데이터 · 준비 · 진행 순서 · 결과 · 의미 · 의사결정 · 현장 착안점 · 참고 사례.
- 결과 수치는 반드시 실제 API/SQL 계산 결과와 일치해야 하며, 추측 수치를 넣지 않는다.

## 7. 사용설명서·메뉴
- 사용설명서 주제는 화면 하나를 단위로 목적 · 메뉴 경로 · 사용법 · 용어 · 알아 둘 지식을 적는다. 업무 사례(플레이북 내용)는 섞지 않는다.
- 상단/사이드 메뉴에서 "플레이북"과 "사용설명서"가 분리되어 보이고, 각 경로 링크(`targetTab`, `targetSub`)가 실제 `DOMAIN_MENUS` 항목으로 이동해야 한다.

## 8. 검증·병합·보고
- 로컬 검증:
  - Rust: `cd services && CARGO_TARGET_DIR=/home/summm1/cargo-target cargo build --release -p ax-erp-api` (가능 시 `cargo test --workspace`)
  - Web: `npm run typecheck && npx next build`
  - E2E 게이트: `./services/tests/e2e/phase2_e2e_smoke.sh`
- 병합·푸시는 사용자 승인 원칙을 따르고, 최종 보고에는 수행 내용 · 검증 결과 · 미검증 항목과 이유 · 다음 단계를 간결하게 적는다.
