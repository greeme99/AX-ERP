// Batch 8 Gap Closure UI Panels:
// - PricePolicyHealthPanel (VK11 / SD-004: Active/expiring policies, tiers, currency mix)
// - ProcurementSpendSummaryPanel (MCE1: Spend by currency, receipt rate %, PR/PO volume)
// - OpsReadinessPanel (SM30/SY-007: Outbox/DLQ health gate & audit log summary)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function PricePolicyHealthPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/sales/price-policy-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byCur: any[] = Array.isArray(data?.byCurrency) ? data.byCurrency : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          가격정책 유효성 · 할인 구간 요약 (VK11 · Batch 8)
          {(data?.expiring30dCount ?? 0) > 0 && (
            <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
              30일 내 만료 {data.expiring30dCount}건
            </span>
          )}
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">유효 / 전체 정책</div>
          <div className="text-base font-bold tabular-nums">{data?.activePolicies ?? 0} / {data?.totalPolicies ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">고객 전용 단가</div>
          <div className="text-base font-bold tabular-nums">{data?.customerSpecificCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">활성 / 전체 할인구간</div>
          <div className="text-base font-bold tabular-nums">{data?.activeTierCount ?? 0} / {data?.tierCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">최대 할인율</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{data?.maxDiscountPct ?? 0}%</div>
        </div>
      </div>
      {byCur.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">통화별 평균단가:</span>
          {byCur.map((c) => (
            <span key={c.currency} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {c.currency} {c.count}건 · 평균 {fmt(c.avgUnitPrice)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProcurementSpendSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/procurement/spend-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byCur: any[] = Array.isArray(data?.byCurrency) ? data.byCurrency : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          구매 지출액 · 입고 진척률 요약 (MCE1 · Batch 8)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            입고율 {data?.receiptRatePct ?? 0}%
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">PR / PO 건수</div>
          <div className="text-base font-bold tabular-nums">{data?.prCount ?? 0} / {data?.poCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">발주 품목라인</div>
          <div className="text-base font-bold tabular-nums">{data?.lineCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">입고 / 발주 수량</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalReceivedQty)} / {fmt(data?.totalOrderedQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">총 발주금액 (명목합계)</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalSpend)}</div>
        </div>
      </div>
      {byCur.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">통화별 지출:</span>
          {byCur.map((c) => (
            <span key={c.currency} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {c.currency} ({c.poCount}건) {fmt(c.spend)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function OpsReadinessPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/ops/readiness-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const healthy = data ? Boolean(data.isHealthy) : true;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          운영 준비도 · Outbox/DLQ · 감사 요약 (SM30/SY-007 · Batch 8)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${healthy ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
            {healthy ? "정상(HEALTHY)" : "점검 필요"}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">Outbox 발행 / 전체</div>
          <div className="text-base font-bold tabular-nums">{data?.outboxPublished ?? 0} / {data?.outboxTotal ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">대기 / DLQ</div>
          <div className={`text-base font-bold tabular-nums ${(data?.outboxDlq ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"}`}>
            {data?.outboxPending ?? 0} / {data?.outboxDlq ?? 0}건
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">감사로그 (액션 수)</div>
          <div className="text-base font-bold tabular-nums">{data?.auditTotal ?? 0}건 ({data?.distinctAuditActions ?? 0})</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">최근 감사 시각 (UTC)</div>
          <div className="text-xs font-mono font-bold text-slate-700">{data?.latestAuditAtUtc ?? "-"}</div>
        </div>
      </div>
    </div>
  );
}
