"use client";
// AX-ERP 가이드의 Playbook 탭: guide.ts의 사례를 장으로 묶어 공통 플레이북 화면에 넘긴다.
import { erpFetch } from "@/lib/api";
import { PLAYBOOKS, type PlaybookItem } from "@/lib/guide";
import type { DomainTab } from "@/lib/menu";
import { PlaybookBoard, type PbBook, type PbProgress } from "./PlaybookBoard";

const CHAPTERS = [
  { id: "ops", title: "1. 일일 운영 점검", intro: "배치와 이벤트 연동, 무결성 상태를 아침에 확인합니다.", ids: ["PB-01"] },
  { id: "trade", title: "2. 영업과 구매", intro: "단가 충돌과 발주·입고·통관 리스크를 확인합니다.", ids: ["PB-02", "PB-03"] },
  { id: "control", title: "3. 품질과 재무 통제", intro: "품질 지표 저하와 월마감 통제를 확인합니다.", ids: ["PB-04", "PB-05"] },
];

const URL = "/api/v1/me/playbook-progress";
const store = {
  load: () => erpFetch<{ progress: PbProgress }>(URL).then((r) => r.progress),
  save: (cases: PbProgress) => erpFetch(URL, { method: "PATCH", body: JSON.stringify({ cases }) }),
};

export function ErpPlaybook({ onNavigate }: { onNavigate: (tab: DomainTab, sub: string) => void }) {
  const toCase = (p: PlaybookItem) => ({
    id: p.id,
    question: p.question,
    path: [{ label: `${p.title} 화면으로 이동 →`, onClick: () => onNavigate(p.targetTab, p.targetSub) }],
    prep: [{ label: "역할", value: p.role }],
    steps: p.checklist.map((text) => ({ text })),
    check: p.result,
    more: [{ label: "의사결정", value: p.decision }],
  });
  const rest = PLAYBOOKS.filter((p) => !CHAPTERS.some((c) => c.ids.includes(p.id)));
  const books: PbBook[] = [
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
  return <PlaybookBoard books={books} store={store} />;
}
