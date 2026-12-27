// Batch 9 Gap Closure UI Panels:
// - SopPeriodSummaryPanel (MD61: Period-level forecast vs actual qty & bias %)
// - SubcontractSummaryPanel (ME2O: FREE_ISSUE / PAID_ISSUE & settlement status summary)
// - UdiRegulatorySummaryPanel (UD01: MFDS / FDA / EU_MDR coverage & expiry 90d / print count)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function SopPeriodSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/scm/sop-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byPeriod: any[] = Array.isArray(data?.byPeriod) ? data.byPeriod : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          S&amp;OP 기간별 수요예측 · 실적 편차 요약 (MD61 · Batch 9)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            총 {data?.totalRows ?? 0}건 · 예측 {fmt(data?.totalForecastQty)}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {byPeriod.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "기간별 예측 데이터가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">기간</th>
                <th className="py-1.5 pr-3 text-right">건수</th>
                <th className="py-1.5 pr-3 text-right">예측수량</th>
                <th className="py-1.5 pr-3 text-right">실적수량</th>
                <th className="py-1.5 pr-3 text-right">차이</th>
                <th className="py-1.5 text-right">편차율</th>
              </tr>
            </thead>
            <tbody>
              {byPeriod.map((p) => (
                <tr key={p.periodKey} className="border-b border-slate-100 last:border-0">
                  <td className="py-1.5 pr-3 font-mono font-bold text-slate-800">{p.periodKey}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{p.count}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{fmt(p.forecastQty)}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{fmt(p.actualQty)}</td>
                  <td className="py-1.5 pr-3 text-right font-mono text-tabactive">{fmt(p.gapQty)}</td>
                  <td className="py-1.5 text-right font-mono">{p.biasPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SubcontractSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/production/subcontract-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byType: any[] = Array.isArray(data?.bySupplyType) ? data.bySupplyType : [];
  const byStatus: any[] = Array.isArray(data?.byStatus) ? data.byStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          외주 사급·유상 / 정산상태 요약 (ME2O · Batch 9)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            총 {data?.totalOrders ?? 0}건 · 가공비 {fmt(data?.totalProcessingFee)}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-1 gap-2.5 text-[11px] md:grid-cols-2">
        {byType.map((t) => (
          <div key={t.supplyType} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
            <div className="flex justify-between font-bold">
              <span className="font-mono">{t.supplyType}</span>
              <span>{t.count}건</span>
            </div>
            <div className="mt-1 font-mono text-slate-600">
              수량 {fmt(t.qty)} · 가공비 <b>{fmt(t.processingFee)}</b>
            </div>
          </div>
        ))}
      </div>
      {byStatus.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">진행상태:</span>
          {byStatus.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건 ({fmt(s.processingFee)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function UdiRegulatorySummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/quality/udi-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byAuth: any[] = Array.isArray(data?.byAuthority) ? data.byAuthority : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          UDI 규제기관별 커버리지 · 만료 경보 요약 (UD01 · Batch 9)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            라벨 발행 {data?.labelPrintCount ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">등록 UDI</div>
          <div className="text-base font-bold tabular-nums">{data?.totalRecords ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">90일 내 만료</div>
          <div className="text-base font-bold tabular-nums text-amber-700">{data?.expiring90dCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">기한 만료</div>
          <div className={`text-base font-bold tabular-nums ${(data?.expiredCount ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"}`}>
            {data?.expiredCount ?? 0}건
          </div>
        </div>
      </div>
      {byAuth.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">규제기관:</span>
          {byAuth.map((a) => (
            <span key={a.authority} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {a.authority} {a.count}건 (만료 {a.expiredCount})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
