// Batch 5 Gap Closure UI Panels:
// - ChannelAnalyticsPanel (MCTA / SD-007: Revenue & order share by sales channel)
// - InspectionSummaryPanel (QA01I/P: PASS/HOLD/FAIL matrix & First Pass Yield %)
// - TraceSummaryPanel (AUT10 / QM-011: LOT/UDI/Audit summary & quick genealogy chips)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ChannelAnalyticsPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [items, setItems] = useState<any[]>([]);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ items?: any[] }>(`/api/v1/sales/channel-analytics?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  const maxAmt = Math.max(1, ...items.map((r) => Number(r.totalAmount ?? 0)));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">채널별 수주금액 · 평균단가 비중 (MCTA · Batch 5)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {items.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "집계할 채널 데이터가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="space-y-2">
          {items.map((r) => {
            const pct = Math.min(100, Math.round((Number(r.totalAmount ?? 0) / maxAmt) * 100));
            return (
              <div key={r.channel} className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-slate-800">{r.channel}</span>
                  <span className="font-mono text-slate-600">{r.orderCount}건 (출고 {r.issuedCount}) · 총 <b>{fmt(r.totalAmount)}</b> · 평균 {fmt(r.avgOrderAmount)}</span>
                </div>
                <div className="h-2 w-full rounded bg-slate-100">
                  <div className="h-2 rounded bg-tabactive" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function InspectionSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/quality/inspection-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  const byType: any[] = Array.isArray(data?.byType) ? data.byType : [];
  const bySource: any[] = Array.isArray(data?.bySource) ? data.bySource : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          검사 유형별 합격률(FPY) · 출처 매트릭스 (QA01I/P · Batch 5)
          <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
            전체 FPY {data?.overallFpyPct ?? 0}%
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-1 gap-2.5 text-[11px] md:grid-cols-3">
        {byType.map((t) => (
          <div key={t.inspectionType} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
            <div className="flex justify-between font-bold">
              <span>{t.inspectionType}</span>
              <span className="text-emerald-700">FPY {t.fpyPct}%</span>
            </div>
            <div className="mt-1 font-mono text-slate-600">
              PASS {t.pass} · HOLD {t.hold} · FAIL {t.fail} (총 {t.total})
            </div>
          </div>
        ))}
      </div>
      {bySource.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">출처:</span>
          {bySource.map((s) => (
            <span key={s.source} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.source} {s.count}건
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function TraceSummaryPanel({
  token,
  companyCode,
  onPickLot,
}: {
  token: string | null;
  companyCode: string;
  onPickLot: (lotNo: string) => void;
}) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/trace/summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  const lots: any[] = Array.isArray(data?.recentLots) ? data.recentLots : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">LOT · UDI · 감사추적 통합 요약 (AUT10 · Batch 5)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">등록 LOT</div>
          <div className="text-lg font-bold">{data?.lotCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">등록 UDI</div>
          <div className="text-lg font-bold">{data?.udiCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">감사로그</div>
          <div className="text-lg font-bold text-tabactive">{data?.auditCount ?? 0}건</div>
        </div>
      </div>
      {lots.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">최근 LOT 빠른 조회:</span>
          {lots.map((l) => (
            <button
              key={l.lotNo}
              type="button"
              onClick={() => onPickLot(l.lotNo)}
              className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono font-semibold text-tabactive hover:bg-blue-100"
            >
              {l.lotNo}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
