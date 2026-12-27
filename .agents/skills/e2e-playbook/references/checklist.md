# 완료 전 자체 점검 (AX-ERP)

- [ ] `apps/erp-web/src/lib/menu.ts`의 메뉴 목록과 실제 `page.tsx` 분기를 대조했고, 진입점 없는 기능을 기록했다.
- [ ] 점검 항목마다 재현 또는 코드 근거(`파일:줄`, HTTP 상태, SQL)가 있다. 추측을 사실처럼 쓰지 않았다.
- [ ] 수정 건마다 빌드·타입체크·API 재검증이 통과했다.
- [ ] `pass: true` 고정이나 `0`건 테이블 정상 응답만으로 과대평가하지 않고, 미검증·빈 데이터 여부를 명시했다.
- [ ] 시나리오 북의 미확인 항목에 구체적 이유(예: 로그인 필요, 외부 기관 미연계)가 적혀 있다.
- [ ] 플레이북 결과 수치가 실제 API/SQL 계산값과 일치한다.
- [ ] 플레이북과 사용설명서가 분리되어 있고 내용이 섞이지 않았다.
- [ ] 모든 `targetTab`/`targetSub` 메뉴 경로가 `DOMAIN_MENUS`와 정확히 일치한다.
- [ ] 시나리오·플레이북 ID가 전역에서 유일하다.
- [ ] 개수(시나리오 수, API 수, 테이블 수)를 보고 전에 코드·DB에서 다시 셌다.
- [ ] 불변 원장(`inventory_tx`, 확정 `journal_entries`, `audit_logs`)을 수정·삭제하지 않았다.
- [ ] `ax-platform-web`의 `directAccessGrantsEnabled: false`를 유지했고, 임시 Keycloak 계정은 정리했다.
- [ ] 기존 untracked 파일(`prototype/.venv-codex.macos-bak/` 등)을 커밋하거나 삭제하지 않았다.
- [ ] 보고에 미검증 항목과 이유, 남은 작업을 적었다.
