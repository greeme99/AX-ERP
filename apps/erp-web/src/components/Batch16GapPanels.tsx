// Batch 16 Benchmark Supremacy UI Panels:
// - GlAuditReadinessPanel (FI-001 vs SAP 9.8: Audit governance readiness score)
// - PricingConflictCheckPanel (VK11 vs SAP 9.7: Overlap & tier monotonicity detector)
// - CostVarianceAlertPanel (FI-018 vs SAP 9.4: Threshold anomaly alert & yield correlation)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function GlAuditReadinessPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/finance/gl-audit-readiness?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const score = Number(data?.readinessScore ?? 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          GL 감사 준비도 · 거버넌스 스코어카드 (FI-001 · Batch 16)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${score >= 75 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            준비도 {score} / 100
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">대차평형 상태</div>
          <div className={`text-sm font-bold ${data?.isBalanced ? "text-emerald-700" : "text-rose-600"}`}>{data?.isBalanced ? "일치(차액 0)" : `차액 ${fmt(data?.balanceDiff)}`}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">역분개 비율</div>
          <div className="text-base font-bold tabular-nums">{data?.reversalRatePct ?? 0}%</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">마감 체크리스트</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{data?.checklistDone ?? 0}/{data?.checklistTotal ?? 0} ({data?.checklistCompletionPct ?? 0}%)</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">자동분개 / 재오픈대기</div>
          <div className="text-base font-bold tabular-nums">{data?.postingRuleCount ?? 0}건 / {data?.pendingReopenRequests ?? 0}건</div>
        </div>
      </div>
    </div>
  );
}

export function PricingConflictCheckPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/sales/pricing-conflict-check?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const clean = data ? Boolean(data.isClean) : true;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          가격조건 중복 · 할인구간 단조성 자동 검증 (VK11 · Batch 16)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${clean ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
            {clean ? "충돌 없음(CLEAN)" : "충돌 감지"}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">재검증</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">검증 대상 정책</div>
          <div className="text-base font-bold tabular-nums">{data?.policyCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">기간 중복 충돌</div>
          <div className={`text-base font-bold tabular-nums ${(data?.overlapCount ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"}`}>{data?.overlapCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">할인구간 역전 오류</div>
          <div className={`text-base font-bold tabular-nums ${(data?.nonMonotonicTierCount ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"}`}>{data?.nonMonotonicTierCount ?? 0}건</div>
        </div>
      </div>
    </div>
  );
}

export function CostVarianceAlertPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/costing/variance-alert-rules?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const clear = data?.alertStatus !== "ATTENTION";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          원가차이 임계치 경보 · 수율 상관 요약 (FI-018 · Batch 16)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${clear ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {data?.alertStatus ?? "CLEAR"} (임계 {fmt(data?.thresholdAmount ?? 100000)})
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">임계 초과 차이 건수</div>
          <div className="text-base font-bold tabular-nums">{data?.highVarianceRows ?? 0} / {data?.totalVarianceRows ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">미확인 고위험 경보</div>
          <div className={`text-base font-bold tabular-nums ${(data?.unackedHighAlerts ?? 0) > 0 ? "text-rose-600" : "text-emerald-700"}`}>{data?.unackedHighAlerts ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">실적 양품 수율</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{data?.productionYieldPct ?? 0}%</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">스크랩 손실률</div>
          <div className="text-base font-bold tabular-nums">{data?.scrapRatePct ?? 0}%</div>
        </div>
      </div>
    </div>
  );
}
