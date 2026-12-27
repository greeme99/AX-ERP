---
name: e2e-playbook
description: 배포된 AX-ERP 웹 앱의 전체 기능을 실제 화면 흐름으로 E2E·UI/UX 점검하고, 미흡한 점을 작은 PR로 보완한 뒤, 데모 데이터·테스트 시나리오 북·현장 플레이북·화면별 사용설명서를 레지스트리 패턴으로 정비·검증하는 Antigravity 스킬. "전체 기능 E2E 점검", "UI/UX 개선", "시나리오 북", "플레이북", "사용설명서 메뉴", "데모 데이터셋" 요청에 사용한다.
---

# E2E 점검 → 보완 → 시나리오 북 → 플레이북·사용설명서 (Antigravity · AX-ERP)

업로드된 Claude `e2e-playbook` 스킬을 **Antigravity 에이전트 도구 체계**와 **AX-ERP 저장소**(`services/` Rust `:4020` + `apps/erp-web/` Next.js 15 `:5184` + PostgreSQL `axedp.erp` + Keycloak `:8081`)에 맞게 전환한 스킬이다.

> **AX-ERP 적용 기준** — 작업을 시작하기 전에 [references/ax-erp-profile.md](references/ax-erp-profile.md)를 먼저 읽는다.
> - 메뉴·T-Code 단일 레지스트리: `apps/erp-web/src/lib/menu.ts` (`DOMAIN_MENUS`)
> - 기존 시나리오 북·플레이북 레지스트리: `apps/erp-web/src/lib/guide.ts` (`E2E_SCENARIOS`, `PlaybookItem`)
> - E2E 회귀 게이트: `services/tests/e2e/phase2_e2e_smoke.sh`, `services/tests/e2e/run_wave1_o2c_e2e.sh`

## Antigravity 도구 매핑

| 단계 / 역할 | Antigravity 사용 도구 |
|---|---|
| 체크리스트·진행 상태 공유 | `update_steps` / `update_focus` |
| 범위·의사결정·병합 승인 질문 | `ask_question` 또는 일반 텍스트 확인 |
| 라이브 UI·화면·콘솔·네트워크 점검 | `browser` 서브에이전트 (`invoke_subagent`, 기존 탭 재사용 시 `send_message`) |
| 점검 보고서·계획·리포트 산출 | 아티팩트 디렉터리(`<appDataDir>/brain/<conversation-id>/*.md` 또는 `.html`) |
| 코드 수정·빌드·API·DB 검증 | `read_file` / `edit_file` / `write_file` / `run_command` |
| 관련 기존 개발 사이클 연계 | `.agents/skills/ax-erp-wave-cycle/SKILL.md` |

## 핵심 원칙

- **사용자 흐름이 단위다** — 화면 하나가 아니라 "수주 → 확정 → 출하지시 → 출고 → 청구 → 전표/원가"처럼 업무가 끝까지 이어지는지 점검한다.
- **보고만 하지 말고 고친다** — 재현된 결함은 회귀 테스트와 함께 작은 단위로 수정하고, 수정하지 못한 항목만 이유와 함께 남긴다.
- **문서의 숫자는 앱·DB가 낸 숫자다** — 플레이북과 시나리오 북의 수치는 실제 API·엔진·SQL로 계산·검증된 값만 적는다. **추측이나 미검증 `pass: true` 고정값으로 점수를 부풀리지 않는다.**
- **사용설명서와 플레이북은 분리한다** — 사용설명서는 화면별 사용법·용어·제약, 플레이북은 업무 상황별 사례(질문 → 화면 → 데이터 → 결과 → 판단)다.
- **사람의 결정은 사람에게 맡긴다** — PR 병합, 운영 배포, 공유 민감 파일(잠금 파일·마이그레이션·CI 스크립트) 변경, 비밀번호 입력·로그인 우회는 절대 임의로 수행하지 않는다.

## 8단계 워크플로우 (상세: `references/phases.md`)

| # | 단계 | 산출물 | 게이트 |
|---|---|---|---|
| 1 | 범위·환경 파악 | 메뉴·T-Code·API 목록, 실행 환경, 기존 점검·열린 PR | `menu.ts`의 모든 탭/하위 메뉴 포함 |
| 2 | E2E·UI/UX 점검 | 점검 보고서(즉시/단기/중기, 파일:줄, API 요청·응답) | 핵심 흐름 실제 실행으로 재현 |
| 3 | 보완 PR/커밋 | 회귀 테스트가 붙은 최소 수정 묶음 | 타입체크·빌드·테스트 통과 |
| 4 | 데모 데이터 | 기능별 기본 데모 데이터(타 모듈 정본 연계) | 화면을 열자마자 의미 있는 결과 확인 |
| 5 | 시나리오 북 | `guide.ts` / 문서 영역별 절차·기대 결과·실제 결과·상태 | 미확인 항목은 이유 명시 |
| 6 | 플레이북 | 현장 상황별 사례(질문·경로·데이터·결과·의미·판단·착안점) | 결과 수치 API/SQL 재현 확인 |
| 7 | 사용설명서·메뉴 | 화면별 사용법·용어·알아 둘 지식, 메뉴 경로 클릭 이동 | 모든 `targetTab`/`targetSub` 실제 메뉴 일치 |
| 8 | 검증·병합·보고 | PR 본문 또는 완료 보고(Before/After/How/검증/남은 제한) | 사용자 승인 뒤에만 병합 |

## 진행 방식

1. 첫 응답에서 수행 범위를 한 줄로 요약하고 `update_steps`로 단계 체크리스트를 세운다.
2. 산출물 양식은 [references/templates.md](references/templates.md)를 따른다.
3. 코드는 [references/registry-pattern.md](references/registry-pattern.md)의 레지스트리 패턴(`menu.ts`, `guide.ts`)에 맞춘다.
4. PR/커밋 하나에는 한 단계(또는 서로 독립된 수정 묶음)만 담는다.
5. 완료 전 [references/checklist.md](references/checklist.md)로 자체 점검하고, 미검증 항목과 이유를 숨기지 않고 보고한다.

## AX-ERP에서 자주 겪는 함정

- **로그인 화면** — `browser` 서브에이전트에서 `SSO 로그인` 상태면 비밀번호를 대신 입력하거나 로그인을 우회하지 않는다. API 검증은 `ax-erp-cli` confidential 클라이언트 임시 계정(`platform:admin` 역할 + `email`/`firstName`/`lastName`/`emailVerified=true`)으로 수행하고 `finally`에서 반드시 삭제한다.
- **`ax-platform-web` 보안 설정** — `directAccessGrantsEnabled: false`는 절대 변경하지 않는다.
- **불변 원장** — `erp.inventory_tx`, 확정 `erp.journal_entries`, `erp.audit_logs`는 `UPDATE`/`DELETE` 금지다.
- **전역 NULL 함정** — `sales_orders.ordered_at` 등 nullable 시각 컬럼에 `TO_CHAR(...)`를 직접 쓰면 `500` 에러가 날 수 있다. `COALESCE`로 방어하고 라이브 API 호출로 확인한다.
- **시나리오 ID 중복** — `E2E_SCENARIOS`·플레이북 ID는 전역에서 유일해야 한다.
- **개수 재확인** — 시나리오 수, API 수, 테이블 수는 보고 전에 코드·DB에서 다시 센다.
- **문체 규칙** — 한국어 문장 끝에는 콜론(`:`)을 쓰지 않는다.
