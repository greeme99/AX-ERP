// Batch 14 Gap Closure UI Panels:
// - CapaSummaryPanel (QM02: CAPA status/type/overdue summary)
// - EcoSummaryPanel (PP/PLM: ECO engineering change status & change type summary)
// - RmaShipmentSummaryPanel (LE-005: Returns/RMA & Shipment Instruction status summary)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function CapaSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/quality/capa-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const byStatus: any[] = Array.isArray(data?.byStatus) ? data.byStatus : [];
  const byType: any[] = Array.isArray(data?.byType) ? data.byType : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          CAPA 시정·예방조치 현황 요약 (QM02 · Batch 14)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            총 {data?.totalCapas ?? 0}건
          </span>
          {(data?.overdueCount ?? 0) > 0 && (
            <span className="ml-1.5 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
              기한초과 {data.overdueCount}건
            </span>
          )}
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">상태:</span>
        {byStatus.map((s) => (
          <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
            {s.status} {s.count}건
          </span>
        ))}
      </div>
      {byType.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">유형:</span>
          {byType.map((t) => (
            <span key={t.capaType} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {t.capaType} {t.count}건
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function EcoSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/plm/eco-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const byStatus: any[] = Array.isArray(data?.byStatus) ? data.byStatus : [];
  const byType: any[] = Array.isArray(data?.byChangeType) ? data.byChangeType : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          ECO 설계변경 요청 요약 (PLM/PP · Batch 14)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            총 {data?.totalEcos ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">상태:</span>
        {byStatus.map((s) => (
          <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
            {s.status} {s.count}건
          </span>
        ))}
      </div>
      {byType.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">변경유형:</span>
          {byType.map((t) => (
            <span key={t.changeType} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {t.changeType} {t.count}건
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function RmaShipmentSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/logistics/rma-shipment-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const rmaList: any[] = Array.isArray(data?.returnsByStatus) ? data.returnsByStatus : [];
  const siList: any[] = Array.isArray(data?.shipmentsByStatus) ? data.shipmentsByStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          반품(RMA) · 출하지시(SI) 현황 요약 (LE-005 · Batch 14)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            RMA {data?.totalReturns ?? 0}건 ({fmt(data?.totalReturnQty)}) · SI {data?.totalShipmentInstructions ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">RMA 상태:</span>
        {rmaList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          rmaList.map((r) => (
            <span key={r.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {r.status} {r.count}건 ({fmt(r.qty)})
            </span>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">출하지시 상태:</span>
        {siList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          siList.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건
            </span>
          ))
        )}
      </div>
    </div>
  );
}
