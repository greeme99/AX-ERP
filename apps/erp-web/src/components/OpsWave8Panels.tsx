// Ops Wave 8 UI Panel: Cross-Company Monthly KPI Snapshot Comparison (AX vs DEMO)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function KpiComparePanel({
  token,
  periodKey,
}: {
  token: string | null;
  periodKey: string;
}) {
  const [rows, setRows] = useState<any[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ items?: any[] }>(
        `/api/v1/finance/kpi-snapshots/compare?periodKey=${encodeURIComponent(periodKey)}`,
        {},
        token,
      );
      setRows(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxBar = Math.max(
    1,
    ...rows.map((r) => Math.max(Number(r.openArAmount ?? 0), Number(r.openApAmount ?? 0))),
  );

  return (
    <div id="fin-kpi-compare" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">
          법인 간 월별 KPI 스냅샷 비교 ({periodKey} · Ops Wave 8·21·25·30)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {rows.length}개 법인
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              downloadCsv(
                `kpi-compare-${periodKey}.csv`,
                ["법인", "미결AR", "미결AP", "재고수량", "총원가", "DLQ"],
                rows.map((r) => [
                  r.companyCode,
                  r.openArAmount,
                  r.openApAmount,
                  r.inventoryQty,
                  r.totalCost,
                  r.outboxDlqCount,
                ]),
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
      <div className="mb-2 flex items-center gap-3 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500" />
          미결 AR
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
          미결 AP
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">법인</th>
              <th className="py-1.5 pr-2 text-right">미결 AR</th>
              <th className="py-1.5 pr-2 text-right">미결 AP</th>
              <th className="py-1.5 pr-2 text-right">재고수량</th>
              <th className="py-1.5 pr-2 text-right">총원가</th>
              <th className="py-1.5 text-right">DLQ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const arPct = Math.min(100, Math.round((Number(r.openArAmount ?? 0) / maxBar) * 100));
              const apPct = Math.min(100, Math.round((Number(r.openApAmount ?? 0) / maxBar) * 100));
              return (
                <tr key={r.companyCode} className="border-b border-slate-100">
                  <td className="py-1.5 pr-2 font-bold text-slate-800">
                    <div>{r.companyCode}</div>
                    <div className="mt-1 space-y-0.5">
                      <div className="h-1 w-20 rounded bg-slate-100" title={`미결 AR: ${fmt(r.openArAmount)}`}>
                        <div className="h-1 rounded bg-blue-500" style={{ width: `${arPct}%` }} />
                      </div>
                      <div className="h-1 w-20 rounded bg-slate-100" title={`미결 AP: ${fmt(r.openApAmount)}`}>
                        <div className="h-1 rounded bg-amber-500" style={{ width: `${apPct}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="py-1.5 pr-2 text-right">{fmt(r.openArAmount)}</td>
                  <td className="py-1.5 pr-2 text-right">{fmt(r.openApAmount)}</td>
                  <td className="py-1.5 pr-2 text-right">{fmt(r.inventoryQty)}</td>
                  <td className="py-1.5 pr-2 text-right">{fmt(r.totalCost)}</td>
                  <td className="py-1.5 text-right">{fmt(r.outboxDlqCount)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-center text-[11px] text-slate-400">
                  {periodKey}에 저장된 법인별 KPI 스냅샷이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
