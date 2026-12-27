// Batch 10 Gap Closure UI Panels:
// - CustomsSummaryPanel (VX01: CIF / Duty / VAT / Landed Cost & status summary)
// - VendorGradeMatrixPanel (ME61: S/A/B/C/D grade distribution & score averages)
// - NcrDefectPpmPanel (QM02: NCR count, defect qty & PPM KPI panel)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function CustomsSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/procurement/customs-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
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
          수입통관 · Landed Cost 집계 요약 (VX01 · Batch 10)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            실효 관세율 {data?.effectiveDutyPct ?? 0}%
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">통관 신고</div>
          <div className="text-base font-bold tabular-nums">{data?.declarationCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">CIF 합계</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalCif)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">관세 / 부가세</div>
          <div className="text-sm font-bold tabular-nums">{fmt(data?.totalDuty)} / {fmt(data?.totalVat)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">총 Landed Cost</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalLandedCost)}</div>
        </div>
      </div>
      {byStatus.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">상태별:</span>
          {byStatus.map((s) => (
            <span key={s.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {s.status} {s.count}건 ({fmt(s.landedCost)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function VendorGradeMatrixPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/procurement/vendor-eval-matrix", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const byGrade: any[] = Array.isArray(data?.byGrade) ? data.byGrade : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          공급업체 등급 분포 · 항목별 평균 점수 (ME61 · Batch 10)
          <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
            종합 평균 {data?.avgTotalScore ?? 0}점 ({data?.evalCount ?? 0}건)
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">품질 평균 (40%)</div>
          <div className="text-base font-bold tabular-nums">{data?.avgQualityScore ?? 0}점</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">납기 평균 (40%)</div>
          <div className="text-base font-bold tabular-nums">{data?.avgDeliveryScore ?? 0}점</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">단가 평균 (20%)</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{data?.avgPriceScore ?? 0}점</div>
        </div>
      </div>
      {byGrade.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">등급 분포:</span>
          {byGrade.map((g) => (
            <span key={g.grade} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {g.grade}등급 {g.count}곳 (평균 {g.avgScore})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function NcrDefectPpmPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/quality/ncr-trend-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const byType: any[] = Array.isArray(data?.byType) ? data.byType : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          NCR 불량률 · PPM 지표 요약 (QM02 · Batch 10)
          <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
            {fmt(data?.defectPpm)} PPM
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">NCR(FAIL/HOLD) / 전체</div>
          <div className="text-base font-bold tabular-nums">{data?.ncrCount ?? 0} / {data?.totalInspections ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">누적 시료수량</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalSampleQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">누적 불량수량</div>
          <div className="text-base font-bold tabular-nums text-rose-600">{fmt(data?.totalDefectQty)}</div>
        </div>
      </div>
      {byType.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">검사 유형별 NCR:</span>
          {byType.map((t) => (
            <span key={t.inspectionType} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {t.inspectionType} {t.ncrCount}건 (불량 {fmt(t.defectQty)})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
