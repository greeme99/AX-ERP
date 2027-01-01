"use client";
// AX-ERP 사용자 가이드 전체 화면: lib/guide.ts 데이터를 공통 GuideScreen 에 넘긴다.
import { useEffect, useState } from "react";
import { GuideScreen, type GuideBook } from "@/components/GuideScreen";
import { erpFetch } from "@/lib/api";
import { E2E_SCENARIOS, MANUAL_TOPICS, PLAYBOOKS, type PlaybookItem } from "@/lib/guide";
import { getStoredToken } from "@/lib/sso";

const CHAPTERS = [
  { id: "ops", title: "1. 일일 운영 점검", intro: "배치와 이벤트 연동, 무결성 상태를 아침에 확인합니다.", ids: ["PB-01"] },
  { id: "trade", title: "2. 영업과 구매", intro: "단가 충돌과 발주·입고·통관 리스크를 확인합니다.", ids: ["PB-02", "PB-03"] },
  { id: "control", title: "3. 품질과 재무 통제", intro: "품질 지표 저하와 월마감 통제를 확인합니다.", ids: ["PB-04", "PB-05"] },
];

const URL = "/api/v1/me/playbook-progress";
const store = {
  load: () => erpFetch<{ progress: Record<string, number[]> }>(URL).then((r) => r.progress),
  save: (cases: Record<string, number[]>) => erpFetch(URL, { method: "PATCH", body: JSON.stringify({ cases }) }),
};

// 업무 화면은 원래 창에서 연다. 창이 없으면 이 창에서 이동한다.
function goto(tab: string, sub: string) {
  const main = window.opener as Window | null;
  if (main && main !== window && !main.closed) {
    main.postMessage({ type: "ax-erp-goto", tab, sub }, window.location.origin);
    main.focus();
  } else {
    window.location.href = `/?goto=${encodeURIComponent(`${tab}:${sub}`)}`;
  }
}

const toCase = (p: PlaybookItem) => ({
  id: p.id,
  question: p.question,
  path: [{ label: `${p.title} 화면`, onClick: () => goto(p.targetTab, p.targetSub) }],
  prep: [{ label: "역할", value: p.role }],
  steps: p.checklist.map((text) => ({ text })),
  check: p.result,
  more: [{ label: "의사결정", value: p.decision }],
});

const rest = PLAYBOOKS.filter((p) => !CHAPTERS.some((c) => c.ids.includes(p.id)));
const BOOKS: GuideBook[] = [
  {
    id: "erp-field",
    code: "Playbook-01",
    title: "AX-ERP 현장 플레이북",
    summary: "역할별 현장 질문을 화면 순서대로 확인합니다. 확인 기준의 수치는 가이드 작성 당시의 실측값입니다.",
    audience: "운영·영업·구매·품질·재무 담당자",
    chapters: [
      ...CHAPTERS.map((c) => ({ ...c, cases: PLAYBOOKS.filter((p) => c.ids.includes(p.id)).map(toCase) })),
      { id: "etc", title: "기타 사례", intro: "", cases: rest.map(toCase) },
    ].filter((c) => c.cases.length),
  },
];

const SCENARIOS = E2E_SCENARIOS.map((s) => ({ ...s, links: [{ label: "해당 화면", onClick: () => goto(s.targetTab, s.targetSub) }] }));
const TOPICS = MANUAL_TOPICS.map((t) => ({
  ...t,
  purpose: `${t.purpose} (T-Code ${t.tcode}, 메뉴 ${t.menuPath})`,
  links: [{ label: "해당 화면", onClick: () => goto(t.targetTab, t.targetSub) }],
}));

export default function GuidePage() {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => setReady(Boolean(getStoredToken())), []);
  if (ready === null) return null;
  if (!ready) {
    return (
      <p style={{ padding: 40, textAlign: "center" }}>
        로그인이 필요합니다. <a href="/" style={{ textDecoration: "underline" }}>AX-ERP 에서 로그인한 뒤</a> 사용자 가이드를 다시 여세요.
      </p>
    );
  }
  return (
    <GuideScreen brand="AX-ERP" badge="ERP HQ" mainName="ax-erp-main" scenarios={SCENARIOS} books={BOOKS} manual={TOPICS} store={store}
      note="수치와 판정은 가이드 작성 당시 기록입니다." />
  );
}
