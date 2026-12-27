// Batch 11 Gap Closure UI Panels:
// - TransferLaneSummaryPanel (VL10B: Plant-to-plant lanes, in-transit count, intercompany volume)
// - ProductionStatusSummaryPanel (CO01/MD04: Completion %, planned/completed/scrap qty by status)
// - SalesStatusSummaryPanel (VA01/VA21: Sales orders & quotes status distribution)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function TransferLaneSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/logistics/transfer-lane-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const lanes: any[] = Array.isArray(data?.lanes) ? data.lanes : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          이전 경로(Lane) · 내부거래 물량 요약 (VL10B · Batch 11)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            In-Transit {data?.inTransitCount ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">이전 오더</div>
          <div className="text-base font-bold tabular-nums">{data?.totalOrders ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">총 이전 수량</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">내부거래 페어 (수량)</div>
          <div className="text-base font-bold tabular-nums">{data?.intercompanyPairCount ?? 0}건 ({fmt(data?.intercompanyQty)})</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">내부거래 금액</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.intercompanyValue)}</div>
        </div>
      </div>
      {lanes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">경로별:</span>
          {lanes.map((l) => (
            <span key={`${l.fromPlant}-${l.toPlant}`} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {l.fromPlant}→{l.toPlant} {l.orderCount}건 (수량 {fmt(l.totalQty)}, 운송중 {l.inTransitCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductionStatusSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/production/order-status-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byStatus: any[] = Array.isArray(data?.byStatus) ? data.byStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          작업지시 상태별 진척 · 스크랩 요약 (CO01/MD04 · Batch 11)
          <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
            완료율 {data?.completionPct ?? 0}%
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">작업지시 건수</div>
          <div className="text-base font-bold tabular-nums">{data?.totalOrders ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">계획 수량</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalPlannedQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">완료 수량</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalCompletedQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">스크랩 수량</div>
          <div className="text-base font-bold tabular-nums text-rose-600">{fmt(data?.totalScrapQty)}</div>
        </div>
      </div>
      {byStatus.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">상태별:</span>
          {byStatus.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건 (완 {fmt(s.completedQty)} / 계 {fmt(s.plannedQty)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function SalesStatusSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/sales/order-status-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const soList: any[] = Array.isArray(data?.salesOrdersByStatus) ? data.salesOrdersByStatus : [];
  const qList: any[] = Array.isArray(data?.quotesByStatus) ? data.quotesByStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          견적 · 수주 상태 분포 요약 (VA01/VA21 · Batch 11)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            견적 {data?.totalQuotes ?? 0}건 · 수주 {data?.totalSalesOrders ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">수주 상태:</span>
        {soList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          soList.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건
            </span>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">견적 상태:</span>
        {qList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          qList.map((q) => (
            <span key={q.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {q.status} {q.count}건 ({fmt(q.totalAmount)})
            </span>
          ))
        )}
      </div>
    </div>
  );
}
