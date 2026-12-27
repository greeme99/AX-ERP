// Batch 4 Gap Closure UI Panels:
// - MrpSummaryPanel (MD04/CO01: BOM/PLM/MO/Forecast integrated summary)
// - PrPoSummaryPanel (ME51N/ME31K: PR->PO conversion rate & status distribution)
// - SalesFunnelPanel (VA01/VA21: Quote -> SO -> Issued -> Invoice -> RMA funnel)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function MrpSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/production/mrp-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">MRP · BOM · PLM · 작업지시 통합 현황 (MD04/CO01 · Batch 4)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">MDM BOM / PLM 리비전</div>
          <div className="text-lg font-bold">{data?.bomCount ?? 0} / {data?.revisionCount ?? 0}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">작업지시(MO) 전체</div>
          <div className="text-lg font-bold">{data?.moTotal ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">진행 중 MO / 완료 MO</div>
          <div className="text-lg font-bold text-amber-700">{data?.moOpen ?? 0} / {data?.moCompleted ?? 0}</div>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">수요예측 건수 (총수량)</div>
          <div className="text-lg font-bold text-tabactive">{data?.forecastCount ?? 0}건 <span className="text-xs font-normal text-slate-500">({fmt(data?.forecastQty ?? 0)})</span></div>
        </div>
      </div>
    </div>
  );
}

export function PrPoSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/procurement/prpo-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  const byPr: any[] = Array.isArray(data?.byPrStatus) ? data.byPrStatus : [];
  const byPo: any[] = Array.isArray(data?.byPoStatus) ? data.byPoStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          PR → PO 전환율 · 상태별 집계 (ME51N/ME31K · Batch 4)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            전환율 {data?.prToPoRatePct ?? 0}%
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-1 gap-2.5 text-[11px] md:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-2.5">
          <div className="mb-1 font-bold text-slate-700">PR 상태 분포 (총 {data?.prTotal ?? 0}건)</div>
          <div className="flex flex-wrap gap-1.5">
            {byPr.map((r) => (
              <span key={r.status} className="rounded bg-slate-100 px-2 py-0.5 font-mono">
                {r.status}: <b>{r.count}</b> ({fmt(r.qty)})
              </span>
            ))}
            {byPr.length === 0 && <span className="text-slate-400">-</span>}
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 p-2.5">
          <div className="mb-1 font-bold text-slate-700">PO 상태 분포</div>
          <div className="flex flex-wrap gap-1.5">
            {byPo.map((r) => (
              <span key={r.status} className="rounded bg-slate-100 px-2 py-0.5 font-mono">
                {r.status}: <b>{r.count}</b>
              </span>
            ))}
            {byPo.length === 0 && <span className="text-slate-400">-</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SalesFunnelPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/sales/order-funnel?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">견적 → 수주 → 출고 → 송장 전환 퍼널 (VA01/VA21 · Batch 4)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">견적 (수락률)</div>
          <div className="text-base font-bold">{data?.quoteTotal ?? 0}건 <span className="text-[11px] font-normal text-emerald-700">({data?.quoteConversionPct ?? 0}%)</span></div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">수주 (확정)</div>
          <div className="text-base font-bold">{data?.soTotal ?? 0}건 <span className="text-[11px] font-normal text-slate-500">({data?.soConfirmed ?? 0})</span></div>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">출고 완료율</div>
          <div className="text-base font-bold text-tabactive">{data?.soIssued ?? 0}건 ({data?.fulfillmentRatePct ?? 0}%)</div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">발행 송장 (금액)</div>
          <div className="text-base font-bold text-emerald-700">{data?.invoiceCount ?? 0}건 <span className="text-[10px] font-normal text-slate-500">({fmt(data?.invoiceAmount ?? 0)})</span></div>
        </div>
        <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">반품(RMA)</div>
          <div className="text-base font-bold text-rose-700">{data?.rmaTotal ?? 0}건</div>
        </div>
      </div>
    </div>
  );
}
