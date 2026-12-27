// Batch 3 Gap Closure UI Panels:
// - VendorEvalSummaryPanel (ME61 / MM-004: Weighted Avg KPIs, Grade Distribution & Ranking)
// - NcrSummaryPanel (QM02 / QM-007: Defect Rate %, IQC/IPQC/OQC Breakdown, CAPA Count)
// - TransferSummaryPanel (VL10B / LE-002: Status KPIs & Intercompany Pair Creation Form)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function VendorEvalSummaryPanel({
  token,
  companyCode,
  vendors,
  onReload,
}: {
  token: string | null;
  companyCode: string;
  vendors: any[];
  onReload: () => void;
}) {
  const [data, setData] = useState<any>(null);
  const [vendorId, setVendorId] = useState("");
  const [period, setPeriod] = useState("2026-12");
  const [qScore, setQScore] = useState("90");
  const [dScore, setDScore] = useState("88");
  const [pScore, setPScore] = useState("85");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/procurement/vendor-eval-summary?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setData(res);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const previewTotal =
    Math.round((Number(qScore || 0) * 0.4 + Number(dScore || 0) * 0.4 + Number(pScore || 0) * 0.2) * 100) / 100;
  const previewGrade = previewTotal >= 90 ? "S" : previewTotal >= 80 ? "A" : previewTotal >= 70 ? "B" : previewTotal >= 60 ? "C" : "D";

  async function saveEval(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const vid = vendorId || vendors[0]?.id;
    if (!vid) return setMsg("공급업체를 선택하세요.");
    setMsg("");
    try {
      await erpFetch(
        "/api/v1/vendor-evaluations",
        {
          method: "POST",
          body: JSON.stringify({
            vendorId: vid,
            evalPeriod: period,
            qualityScore: Number(qScore || 0),
            deliveryScore: Number(dScore || 0),
            priceScore: Number(pScore || 0),
          }),
        },
        token,
      );
      setMsg(`평가 저장 완료 (가중총점 ${previewTotal} · ${previewGrade}등급)`);
      await load();
      onReload();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  const ranking: any[] = Array.isArray(data?.ranking) ? data.ranking : [];
  const byGrade: any[] = Array.isArray(data?.byGrade) ? data.byGrade : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          공급업체 가중 평가(품질40/납기40/단가20) · 등급 랭킹 (ME61 · Batch 3)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {data?.count ?? 0}건
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={ranking.length === 0}
            onClick={() =>
              downloadCsv(
                `vendor-eval-ranking-${companyCode}.csv`,
                ["공급사코드", "공급사명", "평가기간", "총점", "등급"],
                ranking.map((r) => [r.vendorCode, r.vendorName, r.evalPeriod, r.totalScore, r.grade]),
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
          >
            CSV
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
          >
            새로고침
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">평균 총점</div>
          <div className="text-lg font-bold text-tabactive">{data?.avgTotal ?? 0}점</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">평균 품질 / 납기 / 단가</div>
          <div className="text-xs font-bold font-mono mt-1">
            {data?.avgQuality ?? 0} / {data?.avgDelivery ?? 0} / {data?.avgPrice ?? 0}
          </div>
        </div>
        <div className="col-span-2 rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">등급 분포</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {byGrade.map((g) => (
              <span key={g.grade} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-mono font-bold">
                {g.grade}: {g.count}
              </span>
            ))}
            {byGrade.length === 0 && <span className="text-[11px] text-slate-400">-</span>}
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void saveEval(e)} className="grid grid-cols-2 gap-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-[11px] md:grid-cols-6">
        <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">공급업체 선택</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>{v.vendorName}</option>
          ))}
        </select>
        <input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="YYYY-MM" className="rounded border border-slate-300 bg-white px-2 py-1 font-mono" />
        <input type="number" min="0" max="100" value={qScore} onChange={(e) => setQScore(e.target.value)} placeholder="품질(40%)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" min="0" max="100" value={dScore} onChange={(e) => setDScore(e.target.value)} placeholder="납기(40%)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" min="0" max="100" value={pScore} onChange={(e) => setPScore(e.target.value)} placeholder="단가(20%)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-2 py-1 font-semibold text-white disabled:opacity-50">
          저장 ({previewTotal} · {previewGrade})
        </button>
      </form>

      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">공급사코드</th>
              <th className="py-1.5 pr-2">공급사명</th>
              <th className="py-1.5 pr-2">기간</th>
              <th className="py-1.5 pr-2 text-right">총점</th>
              <th className="py-1.5 text-center">등급</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, idx) => (
              <tr key={`${r.vendorCode}-${idx}`} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono">{r.vendorCode}</td>
                <td className="py-1.5 pr-2 font-semibold">{r.vendorName}</td>
                <td className="py-1.5 pr-2 font-mono">{r.evalPeriod}</td>
                <td className="py-1.5 pr-2 text-right font-mono font-bold">{r.totalScore}</td>
                <td className="py-1.5 text-center">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">{r.grade}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NcrSummaryPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>("/api/v1/quality/ncr-summary", {}, token);
      setData(res);
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const byType: any[] = Array.isArray(data?.byType) ? data.byType : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          부적합(NCR) · 불량률 · CAPA 연계 요약 (QM02 · Batch 3)
        </h3>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
        >
          새로고침
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">전체 검사</div>
          <div className="text-lg font-bold">{data?.totalInspections ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">부적합(FAIL/HOLD)</div>
          <div className="text-lg font-bold text-rose-700">{data?.ncrCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">누적 불량률</div>
          <div className="text-lg font-bold text-amber-700">{data?.defectRatePct ?? 0}%</div>
        </div>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">등록 CAPA 조치</div>
          <div className="text-lg font-bold text-emerald-700">{data?.capaCount ?? 0}건</div>
        </div>
      </div>
      {byType.length > 0 && (
        <div className="flex flex-wrap gap-2 text-[11px]">
          {byType.map((t) => (
            <span key={t.inspectionType} className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono">
              <b>{t.inspectionType}</b>: {t.totalCount}건 (NCR {t.ncrCount}건)
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function TransferSummaryPanel({
  token,
  companyCode,
}: {
  token: string | null;
  companyCode: string;
}) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/logistics/transfer-summary?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setData(res);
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
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          거점/해외 이전 상태별 · 내부거래 집계 요약 (VL10B · Batch 3)
        </h3>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
        >
          새로고침
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        {["PLANNED", "IN_TRANSIT", "RECEIVED"].map((st) => {
          const hit = byStatus.find((x) => x.status === st);
          return (
            <div key={st} className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
              <div className="text-[11px] text-slate-500">{st}</div>
              <div className="text-lg font-bold">
                {hit?.count ?? 0}건 <span className="text-xs font-normal text-slate-400">({fmt(hit?.totalQty ?? 0)})</span>
              </div>
            </div>
          );
        })}
        <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">내부거래 페어</div>
          <div className="text-lg font-bold text-tabactive">
            {data?.intercompanyCount ?? 0}건 <span className="text-[11px] font-normal text-slate-500">({fmt(data?.intercompanyAmount ?? 0)})</span>
          </div>
        </div>
      </div>
    </div>
  );
}
