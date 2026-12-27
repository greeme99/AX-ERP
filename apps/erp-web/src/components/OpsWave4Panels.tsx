// Ops Wave 4 UI Panel: 6-Month KPI Snapshot Trend (AR / AP / Total Cost)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function KpiTrendPanel({
  token,
  companyCode,
}: {
  token: string | null;
  companyCode: string;
}) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/finance/kpi-snapshots/trend?companyCode=${encodeURIComponent(companyCode)}&months=6`,
        {},
        token,
      );
      setData(res);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const series: any[] = Array.isArray(data?.series) ? data.series : [];
  const maxVal = Math.max(Number(data?.maxValue ?? 0), 1);

  return (
    <div id="fin-kpi-trend" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          최근 6개월 재무 · 원가 KPI 추이 (Ops Wave 4·24·29)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {series.length}개월
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={series.length === 0}
            onClick={() =>
              downloadCsv(
                `kpi-trend-${companyCode}.csv`,
                ["기간", "미결AR", "미결AP", "총원가"],
                series.map((s) => [s.periodKey, s.openArAmount, s.openApAmount, s.totalCost]),
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
          >
            CSV
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
          >
            새로고침
          </button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
          평균 미결 AR <b className="text-blue-700">{fmt(data?.avgOpenAr)}</b>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
          평균 미결 AP <b className="text-amber-700">{fmt(data?.avgOpenAp)}</b>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          평균 총원가 <b className="text-emerald-700">{fmt(data?.avgTotalCost)}</b>
        </span>
      </div>
      {series.length === 0 ? (
        <div className="py-3 text-center text-[11px] text-slate-400">
          스냅샷을 저장하면 최근 6개월 추이 막대가 표시됩니다.
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          {series.map((s) => {
            const arPct = Math.min(100, Math.round((Number(s.openArAmount ?? 0) / maxVal) * 100));
            const apPct = Math.min(100, Math.round((Number(s.openApAmount ?? 0) / maxVal) * 100));
            const costPct = Math.min(100, Math.round((Number(s.totalCost ?? 0) / maxVal) * 100));
            return (
              <div key={s.periodKey} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">{s.periodKey}</span>
                  <span className="text-slate-500">
                    AR {fmt(s.openArAmount)} · AP {fmt(s.openApAmount)} · 원가 {fmt(s.totalCost)}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <div className="h-1.5 w-full rounded bg-slate-100" title={`미결 AR: ${fmt(s.openArAmount)}`}>
                    <div className="h-1.5 rounded bg-blue-500" style={{ width: `${arPct}%` }} />
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-100" title={`미결 AP: ${fmt(s.openApAmount)}`}>
                    <div className="h-1.5 rounded bg-amber-500" style={{ width: `${apPct}%` }} />
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-100" title={`총원가: ${fmt(s.totalCost)}`}>
                    <div className="h-1.5 rounded bg-emerald-500" style={{ width: `${costPct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
