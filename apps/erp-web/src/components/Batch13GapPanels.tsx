// Batch 13 Gap Closure UI Panels:
// - ChannelHealthPanel (MCTA: Monthly revenue trend & quote-to-order conversion rate)
// - InspectionSourceMatrixPanel (QA01I/P: Type x Source cross-tab with FPY % & defect qty)
// - PrPoHealthPanel (ME51N/ME31K: PR status, PO approval & contract price window health)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ChannelHealthPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/sales/channel-health?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byMonth: any[] = Array.isArray(data?.byMonth) ? data.byMonth : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          월별 수주 매출 · 견적 전환율 (MCTA · Batch 13)
          <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
            견적 전환율 {data?.quoteConversionPct ?? 0}% ({data?.acceptedQuoteCount ?? 0}/{data?.quoteCount ?? 0})
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {byMonth.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "월별 집계 데이터가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {byMonth.map((m) => (
            <span key={m.periodKey} className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono">
              <b>{m.periodKey}</b> · {m.orderCount}건 · <span className="text-tabactive font-bold">{fmt(m.revenue)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function InspectionSourceMatrixPanel({ token }: { token: string | null }) {
  const [cells, setCells] = useState<any[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ cells?: any[] }>("/api/v1/quality/inspection-source-matrix", {}, token);
      setCells(Array.isArray(res?.cells) ? res.cells : []);
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">검사유형 × 연동출처 교차 매트릭스 (QA01I/P · Batch 13)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {cells.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "교차 집계할 검사 데이터가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">유형</th>
                <th className="py-1.5 pr-3">출처</th>
                <th className="py-1.5 pr-3 text-right">합격/전체</th>
                <th className="py-1.5 pr-3 text-right">FPY</th>
                <th className="py-1.5 text-right">불량수량</th>
              </tr>
            </thead>
            <tbody>
              {cells.map((c) => (
                <tr key={`${c.inspectionType}-${c.source}`} className="border-b border-slate-100 last:border-0">
                  <td className="py-1.5 pr-3 font-mono font-bold text-slate-800">{c.inspectionType}</td>
                  <td className="py-1.5 pr-3 font-mono text-slate-600">{c.source}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{c.pass} / {c.total}</td>
                  <td className="py-1.5 pr-3 text-right font-mono font-semibold text-emerald-700">{c.fpyPct}%</td>
                  <td className="py-1.5 text-right font-mono">{fmt(c.defectQty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function PrPoHealthPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/procurement/pr-po-health?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const prList: any[] = Array.isArray(data?.prByStatus) ? data.prByStatus : [];
  const poList: any[] = Array.isArray(data?.poByApproval) ? data.poByApproval : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          PR 상태 · PO 결재 · 단가계약 현황 (ME51N/ME31K · Batch 13)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            유효 단가계약 {data?.contractWindowActive ?? 0}/{data?.contractWindowTotal ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">PR 상태:</span>
        {prList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          prList.map((r) => (
            <span key={r.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {r.status} {r.count}건
            </span>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="font-bold text-slate-500">PO 결재:</span>
        {poList.length === 0 ? (
          <span className="text-slate-400">없음</span>
        ) : (
          poList.map((r) => (
            <span key={r.approvalStatus} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {r.approvalStatus} {r.count}건
            </span>
          ))
        )}
      </div>
    </div>
  );
}
