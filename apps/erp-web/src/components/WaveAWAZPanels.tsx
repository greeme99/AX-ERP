// Wave AW~AZ UI Panels: Code Rules Preview, Gross Margin (GM%), Tax Code 4-Country Seed
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function CodeRulesPreviewPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/system/code-rules-preview", {}, token));
    } catch {
      // silent
    }
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">문서번호 채번 미리보기 · 다음 시퀀스 (Wave AW)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">미리보기 조회</button>
      </div>
      <div className="text-[11px] text-slate-500">
        미리보기 대상 규칙: <b className="tabular-nums">{data?.count ?? 0}건</b>
        {(data?.items ?? []).slice(0, 3).map((it: any) => (
          <span key={it.entity} className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
            {it.entity}: {it.nextCodePreview}
          </span>
        ))}
      </div>
    </div>
  );
}

export function GrossMarginPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/finance/gross-margin", {}, token));
    } catch {
      // silent
    }
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">품목별 매출총이익률(GM%) 분석 (Wave AX)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">총 매출</div><div className="font-bold tabular-nums">{fmt(data?.totalRevenue)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">표준원가</div><div className="font-bold tabular-nums">{fmt(data?.totalCost)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">매출총이익</div><div className="font-bold tabular-nums">{fmt(data?.totalGrossProfit)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2"><div className="text-[10px] text-blue-700">GM%</div><div className="font-bold tabular-nums">{data?.totalGrossMarginPct ?? 0}%</div></div>
      </div>
    </div>
  );
}

export function TaxSeedButton({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [msg, setMsg] = useState("");
  async function seed() {
    if (!token) return;
    try {
      const res = await erpFetch<any>(`/api/v1/finance/tax-codes/seed-defaults?companyCode=${encodeURIComponent(companyCode)}`, { method: "POST" }, token);
      setMsg(`4개국 시드 완료 (신규 ${res.inserted ?? 0}건)`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs text-slate-700">
        <b>거점 세금코드 기본값 일괄 시드 (Wave AZ)</b> — KR(10%) · US(8%) · JP(10%) · VN(8%) 멱등 시드
        {msg && <span className="ml-2 font-semibold text-blue-700">{msg}</span>}
      </div>
      <button type="button" disabled={!token} onClick={() => void seed()} className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
        4개국 세금코드 시드
      </button>
    </div>
  );
}
