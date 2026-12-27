// Batch 15 Gap Closure UI Panels:
// - ProductionResultsSummaryPanel (PP: Good/scrap qty, yield % & source breakdown)
// - ClosingRulesSummaryPanel (FI: Closing checklist completion %, posting rules & GL accounts)
// - CodificationInboxSummaryPanel (SY: Code rules count & top processed inbox event types)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ProductionResultsSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/production/results-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const bySource: any[] = Array.isArray(data?.bySource) ? data.bySource : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          생산실적 수율 · 출처별 집계 (CO01/FI-018 · Batch 15)
          <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
            수율 {data?.yieldPct ?? 0}% ({data?.resultCount ?? 0}건)
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">양품 수량</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalGoodQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">스크랩 수량</div>
          <div className="text-base font-bold tabular-nums text-rose-600">{fmt(data?.totalScrapQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">실적 건수</div>
          <div className="text-base font-bold tabular-nums">{data?.resultCount ?? 0}건</div>
        </div>
      </div>
      {bySource.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">출처:</span>
          {bySource.map((s) => (
            <span key={s.source} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.source} {s.count}건 (양 {fmt(s.goodQty)} / 폐 {fmt(s.scrapQty)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClosingRulesSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/finance/closing-rules-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byStatus: any[] = Array.isArray(data?.checklistByStatus) ? data.checklistByStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          마감 체크리스트 · 자동분개 규칙 · GL 요약 (FI-001 · Batch 15)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            완료율 {data?.completionPct ?? 0}% ({data?.checklistDone ?? 0}/{data?.checklistTotal ?? 0})
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">체크리스트 항목</div>
          <div className="text-base font-bold tabular-nums">{data?.checklistTotal ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">자동분개 규칙</div>
          <div className="text-base font-bold tabular-nums">{data?.postingRuleCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">GL 계정과목</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{data?.glAccountCount ?? 0}개</div>
        </div>
      </div>
      {byStatus.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">상태:</span>
          {byStatus.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function CodificationInboxSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/system/codification-inbox-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const topTypes: any[] = Array.isArray(data?.topInboxTypes) ? data.topInboxTypes : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          채번 규칙 · 이벤트 인박스 처리 요약 (SM30/SY-007 · Batch 15)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            채번 {data?.codeRuleCount ?? 0}종 · 인박스 {fmt(data?.inboxTotal)}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {topTypes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">상위 이벤트:</span>
          {topTypes.map((t) => (
            <span key={t.type} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {t.type} ({fmt(t.count)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
