# 코드 구조: 레지스트리 + 공용 화면 + 링크 검증 (AX-ERP)

플레이북과 사용설명서는 **데이터(레지스트리)**와 **화면(공용 컴포넌트)**을 분리한다. 새 시나리오·새 주제는 데이터 배열만 확장하면 된다.

## 1. AX-ERP 기존 레지스트리 매핑

- 메뉴·T-Code 단일 소스: `apps/erp-web/src/lib/menu.ts` (`DOMAIN_MENUS`, `DomainTab`, `SubMenuItem`)
- 시나리오 북·플레이북 데이터: `apps/erp-web/src/lib/guide.ts` (`E2E_SCENARIOS`, `PlaybookItem`)
- 공용 UI 컴포넌트: `SmartGrid`, `ListReport`, `ObjectPage`, `TabbedObjectPage`, `PrintDocument` (`apps/erp-web/src/components/`)

## 2. 확장 타입 기준 (TypeScript)

```ts
export type ScreenLink = {
  label: string;
  targetTab: DomainTab;
  targetSub: string;
  tcode?: string;
};

export type ManualTopic = {
  id: string;
  title: string;
  tcode?: string;
  purpose: string;
  path: ScreenLink[];
  steps: string[];
  terms: { term: string; meaning: string }[];
  knowledge: string[];
};

export type PlaybookScenario = {
  id: string; // 모든 플레이북·시나리오에서 전역 유일
  question: string;
  path: ScreenLink[];
  setup?: string;
  steps: string[];
  result: string;
  meaning: string;
  decision: string;
  tips: string[];
  reference?: string;
};
```

## 3. 필수 검증 항목

1. **메뉴 경로 정합성** — 모든 `targetTab`·`targetSub` 조합이 `DOMAIN_MENUS`에 실제로 존재하는지 확인한다.
2. **ID 유일성** — `E2E_SCENARIOS`와 플레이북·사용설명서 ID가 전역에서 중복되지 않는지 확인한다.
3. **API 경로 존재** — 플레이북/패널이 호출하는 `/api/v1/...` 엔드포인트가 `services/crates/ax-erp-api/src/`에 등록되어 있는지 확인한다.
4. **결과 수치 재현** — 문서/플레이북에 적힌 수치를 실제 API·SQL 실행 결과로 대조한다.
5. **0건/고정 통과 분리** — 데이터가 `0`건이거나 `pass: true` 고정 조건인 항목은 실측 통과와 구분해 표시한다.
6. **타입체크·빌드** — `npm run typecheck && npx next build` 통과 여부를 확인한다.
