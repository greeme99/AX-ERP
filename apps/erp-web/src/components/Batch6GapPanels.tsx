// Batch 6 Gap Closure UI Panels:
// - VatCompliancePanel (VF03 / FI-002: Multi-country tax code coverage & supply/VAT simulator)
// - CostSummaryPanel (FI-018: Cost runs, standard cost, variance & anomaly ack summary)
// - MultiEntityMatrixPanel (OX02: Cross-company / plant isolation matrix & intercompany count)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function VatCompliancePanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);
  const [supplyAmt, setSupplyAmt] = useState("1000000");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/finance/tax-analytics?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byCountry: any[] = Array.isArray(data?.byCountry) ? data.byCountry : [];
  const baseAmt = Math.max(0, Number(supplyAmt || 0));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">국가별 세금코드 커버리지 · 세액 시뮬레이터 (VF03 · Batch 6)</h3>
        <div className="flex items-center gap-2 text-[11px]">
          <label className="flex items-center gap-1 text-slate-600">
            공급가액
            <input
              type="number"
              value={supplyAmt}
              onChange={(e) => setSupplyAmt(e.target.value)}
              className="w-28 rounded border border-slate-300 bg-white px-2 py-0.5 text-right font-mono"
            />
          </label>
          <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700">새로고침</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">송장 건수</div>
          <div className="text-base font-bold tabular-nums">{data?.invoiceCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">송장 합계</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.invoiceTotal)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">연계 수주(SO)</div>
          <div className="text-base font-bold tabular-nums">{data?.salesOrderCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">연계 발주(PO)</div>
          <div className="text-base font-bold tabular-nums">{data?.purchaseOrderCount ?? 0}건</div>
        </div>
      </div>

      {byCountry.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "등록된 국가별 세금코드가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">국가</th>
                <th className="py-1.5 pr-3 text-right">활성/전체 코드</th>
                <th className="py-1.5 pr-3 text-right">평균 세율</th>
                <th className="py-1.5 pr-3 text-right">세율 범위</th>
                <th className="py-1.5 pr-3 text-right">예상 세액</th>
                <th className="py-1.5 text-right">예상 합계</th>
              </tr>
            </thead>
            <tbody>
              {byCountry.map((r) => {
                const estTax = Math.round(baseAmt * (Number(r.avgRatePct ?? 0) / 100));
                return (
                  <tr key={r.countryCode} className="border-b border-slate-100 last:border-0">
                    <td className="py-1.5 pr-3 font-mono font-bold text-slate-800">{r.countryCode}</td>
                    <td className="py-1.5 pr-3 text-right font-mono">{r.activeCodes} / {r.totalCodes}</td>
                    <td className="py-1.5 pr-3 text-right font-mono font-semibold">{r.avgRatePct}%</td>
                    <td className="py-1.5 pr-3 text-right font-mono text-slate-500">{r.minRatePct}% ~ {r.maxRatePct}%</td>
                    <td className="py-1.5 pr-3 text-right font-mono text-tabactive">{fmt(estTax)}</td>
                    <td className="py-1.5 text-right font-mono font-bold">{fmt(baseAmt + estTax)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CostSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/costing/summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const byBasis: any[] = Array.isArray(data?.byAllocationBasis) ? data.byAllocationBasis : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          제조원가 실행 · 차이분석 · 이상징후 요약 (FI-018 · Batch 6)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${(data?.unackedVarianceCount ?? 0) > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
            미확인 이상징후 {data?.unackedVarianceCount ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">원가 실행 / 표준원가</div>
          <div className="text-base font-bold tabular-nums">{data?.runCount ?? 0} / {data?.stdCostCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">누적 총 제조원가</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalCost)}</div>
          <div className="text-[10px] text-slate-500">재 {fmt(data?.totalMaterialCost)} · 노 {fmt(data?.totalLaborCost)} · 경 {fmt(data?.totalOverheadCost)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">가격 / 수량 차이</div>
          <div className="text-sm font-bold tabular-nums">{fmt(data?.priceVariance)} / {fmt(data?.usageVariance)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">총 차이 (확인 완료)</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalVariance)}</div>
          <div className="text-[10px] text-slate-500">ACK {data?.ackCount ?? 0} / 차이 {data?.varianceCount ?? 0}건</div>
        </div>
      </div>
      {byBasis.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">배부기준:</span>
          {byBasis.map((b) => (
            <span key={b.basis} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {b.basis} {b.count}건 · {fmt(b.poolOverhead)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function MultiEntityMatrixPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/org/entity-matrix", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const entities: any[] = Array.isArray(data?.entities) ? data.entities : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          다법인 · 사업장 격리 매트릭스 (OX02 · Batch 6)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            법인 {data?.companyCount ?? 0} · 사업장 {data?.totalPlantCount ?? 0} · 내부거래 페어 {data?.intercompanyPairCount ?? 0}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {entities.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "법인 마스터 데이터가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">법인코드</th>
                <th className="py-1.5 pr-3">법인명</th>
                <th className="py-1.5 pr-3">국가/통화</th>
                <th className="py-1.5 pr-3">사업장</th>
                <th className="py-1.5 pr-3 text-right">수주(SO)</th>
                <th className="py-1.5 pr-3 text-right">발주(PO)</th>
                <th className="py-1.5 pr-3 text-right">전표(JE)</th>
                <th className="py-1.5 text-right">창고</th>
              </tr>
            </thead>
            <tbody>
              {entities.map((e) => (
                <tr key={e.companyCode} className="border-b border-slate-100 last:border-0">
                  <td className="py-1.5 pr-3 font-mono font-bold text-slate-800">{e.companyCode}</td>
                  <td className="py-1.5 pr-3">{e.companyName}</td>
                  <td className="py-1.5 pr-3 font-mono text-slate-600">{e.countryCode} / {e.currency}</td>
                  <td className="py-1.5 pr-3 font-mono text-slate-600">
                    {Array.isArray(e.plants) && e.plants.length > 0
                      ? e.plants.map((p: any) => p.plantCode).join(", ")
                      : "-"}
                  </td>
                  <td className="py-1.5 pr-3 text-right font-mono">{e.salesOrderCount}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{e.purchaseOrderCount}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{e.journalEntryCount}</td>
                  <td className="py-1.5 text-right font-mono">{e.warehouseCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
