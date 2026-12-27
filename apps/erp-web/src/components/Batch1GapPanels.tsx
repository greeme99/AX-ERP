// Batch 1 Gap Closure UI Panels:
// - CustomsDeclarationPanel (VX01 / MM-007: Landed Cost, HS/BL, Status Machine)
// - ProcurementAnalyticsPanel (MCE1 / MM-008: Spend by Vendor, Currency, PR Status, Eval Score)
// - PriceConditionPanel (VK11 / SD-004: Tiered Quantity Discounts & Live Price Simulator)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function CustomsDeclarationPanel({
  token,
  companyCode,
  purchaseOrders,
}: {
  token: string | null;
  companyCode: string;
  purchaseOrders: any[];
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [poId, setPoId] = useState("");
  const [blNo, setBlNo] = useState("");
  const [hsCode, setHsCode] = useState("8542.31-0000");
  const [originCountry, setOriginCountry] = useState("US");
  const [currency, setCurrency] = useState("USD");
  const [cifAmount, setCifAmount] = useState("1000");
  const [tariffRatePct, setTariffRatePct] = useState("8");
  const [freightFee, setFreightFee] = useState("120");
  const [insuranceFee, setInsuranceFee] = useState("20");
  const [brokerageFee, setBrokerageFee] = useState("30");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ items?: any[] }>(
        `/api/v1/procurement/customs-declarations?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setRows(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const cif = Number(cifAmount || 0);
  const rate = Number(tariffRatePct || 0);
  const estDuty = Math.round(cif * (rate / 100) * 100) / 100;
  const estVat = Math.round((cif + estDuty) * 0.1 * 100) / 100;
  const estLanded =
    Math.round(
      (cif + estDuty + estVat + Number(freightFee || 0) + Number(insuranceFee || 0) + Number(brokerageFee || 0)) *
        100,
    ) / 100;

  async function createDecl(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg("");
    try {
      const res = await erpFetch<any>(
        "/api/v1/procurement/customs-declarations",
        {
          method: "POST",
          body: JSON.stringify({
            companyCode,
            poId: poId || null,
            blNo: blNo.trim() || null,
            hsCode: hsCode.trim(),
            originCountry,
            currency,
            cifAmount: cif,
            tariffRatePct: rate,
            freightFee: Number(freightFee || 0),
            insuranceFee: Number(insuranceFee || 0),
            brokerageFee: Number(brokerageFee || 0),
          }),
        },
        token,
      );
      setMsg(`통관 신고 등록 완료 · ${res?.declarationNo ?? ""} (착지가격 ${fmt(res?.landedCost)} ${currency})`);
      setBlNo("");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  async function setStatus(id: string, status: "INSPECTED" | "CLEARED") {
    if (!token) return;
    if (status === "CLEARED" && !window.confirm("이 통관 건을 최종 통관 완료(CLEARED) 처리하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/procurement/customs-declarations/${id}/status`,
        { method: "POST", body: JSON.stringify({ status }) },
        token,
      );
      setMsg(`통관 상태 변경 완료: ${status}`);
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  const importPos = purchaseOrders.filter((p) => p.poType === "IMPORT" || (p.currency ?? "KRW") !== "KRW");

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          수입 통관 신고 · Landed Cost(총 착지가격) 관리 (VX01 · Batch 1)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {rows.length}건
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              downloadCsv(
                `customs-declarations-${companyCode}.csv`,
                ["신고번호", "PO번호", "B/L", "HS코드", "원산지", "통화", "CIF", "관세", "부가세", "운임", "보험", "수수료", "총착지가격", "상태"],
                rows.map((r) => [
                  r.declarationNo,
                  r.poNo ?? "",
                  r.blNo ?? "",
                  r.hsCode,
                  r.originCountry,
                  r.currency,
                  r.cifAmount,
                  r.dutyAmount,
                  r.vatAmount,
                  r.freightFee,
                  r.insuranceFee,
                  r.brokerageFee,
                  r.landedCost,
                  r.status,
                ]),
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

      <form onSubmit={(e) => void createDecl(e)} className="grid grid-cols-2 gap-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-[11px] md:grid-cols-6">
        <select value={poId} onChange={(e) => setPoId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">PO 선택 (선택사항)</option>
          {importPos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.poNo} ({p.currency})
            </option>
          ))}
        </select>
        <input value={blNo} onChange={(e) => setBlNo(e.target.value)} placeholder="B/L 번호" className="rounded border border-slate-300 bg-white px-2 py-1" />
        <input value={hsCode} onChange={(e) => setHsCode(e.target.value)} placeholder="HS 코드" className="rounded border border-slate-300 bg-white px-2 py-1" />
        <input value={originCountry} onChange={(e) => setOriginCountry(e.target.value)} placeholder="원산지 (US/JP)" className="rounded border border-slate-300 bg-white px-2 py-1" />
        <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="USD">USD</option>
          <option value="JPY">JPY</option>
          <option value="EUR">EUR</option>
          <option value="KRW">KRW</option>
        </select>
        <input type="number" step="0.01" min="0" value={cifAmount} onChange={(e) => setCifAmount(e.target.value)} placeholder="CIF 과세가격" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" step="0.1" min="0" value={tariffRatePct} onChange={(e) => setTariffRatePct(e.target.value)} placeholder="관세율(%)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" step="0.01" min="0" value={freightFee} onChange={(e) => setFreightFee(e.target.value)} placeholder="운임" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" step="0.01" min="0" value={insuranceFee} onChange={(e) => setInsuranceFee(e.target.value)} placeholder="보험료" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" step="0.01" min="0" value={brokerageFee} onChange={(e) => setBrokerageFee(e.target.value)} placeholder="통관수수료" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <div className="flex items-center justify-end font-mono text-[11px] font-bold text-slate-700">
          예상 착지가격 {fmt(estLanded)}
        </div>
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1 font-semibold text-white disabled:opacity-50">
          신고 등록
        </button>
      </form>

      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">신고번호</th>
              <th className="py-1.5 pr-2">PO / B/L</th>
              <th className="py-1.5 pr-2">HS코드 / 원산지</th>
              <th className="py-1.5 pr-2 text-right">CIF</th>
              <th className="py-1.5 pr-2 text-right">관세 / 부가세</th>
              <th className="py-1.5 pr-2 text-right">부대비용</th>
              <th className="py-1.5 pr-2 text-right font-bold">총 착지가격</th>
              <th className="py-1.5 pr-2">상태</th>
              <th className="py-1.5 text-right">처리</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono text-[11px] font-semibold">{r.declarationNo}</td>
                <td className="py-1.5 pr-2 text-[11px]">
                  <div>{r.poNo ?? "-"}</div>
                  <div className="text-slate-400 font-mono">{r.blNo ?? "-"}</div>
                </td>
                <td className="py-1.5 pr-2 text-[11px] font-mono">
                  {r.hsCode} <span className="text-slate-400">({r.originCountry})</span>
                </td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(r.cifAmount)} {r.currency}</td>
                <td className="py-1.5 pr-2 text-right font-mono text-[11px]">
                  {fmt(r.dutyAmount)} / {fmt(r.vatAmount)}
                </td>
                <td className="py-1.5 pr-2 text-right font-mono text-[11px]">
                  {fmt(Number(r.freightFee ?? 0) + Number(r.insuranceFee ?? 0) + Number(r.brokerageFee ?? 0))}
                </td>
                <td className="py-1.5 pr-2 text-right font-mono font-bold text-tabactive">
                  {fmt(r.landedCost)} {r.currency}
                </td>
                <td className="py-1.5 pr-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      r.status === "CLEARED"
                        ? "bg-emerald-50 text-emerald-700"
                        : r.status === "INSPECTED"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="py-1.5 text-right whitespace-nowrap">
                  {r.status === "DECLARED" && (
                    <button type="button" onClick={() => void setStatus(r.id, "INSPECTED")} className="rounded bg-amber-600 px-2 py-0.5 text-[10px] text-white">
                      검사완료
                    </button>
                  )}
                  {r.status === "INSPECTED" && (
                    <button type="button" onClick={() => void setStatus(r.id, "CLEARED")} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white">
                      통관완료
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-4 text-center text-[11px] text-slate-400">
                  {token ? "등록된 수입 통관 신고 내역이 없습니다." : "로그인 후 조회 가능합니다."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ProcurementAnalyticsPanel({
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
        `/api/v1/procurement/analytics?companyCode=${encodeURIComponent(companyCode)}`,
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

  const byVendor: any[] = Array.isArray(data?.byVendor) ? data.byVendor : [];
  const byCurrency: any[] = Array.isArray(data?.byCurrency) ? data.byCurrency : [];
  const byPoType: any[] = Array.isArray(data?.byPoType) ? data.byPoType : [];
  const byPrStatus: any[] = Array.isArray(data?.byPrStatus) ? data.byPrStatus : [];
  const maxVendorAmt = Math.max(1, ...byVendor.map((v) => Number(v.totalAmount ?? 0)));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          공급사별·통화별·상태별 구매 심층 분석 (MCE1 · Batch 1)
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={byVendor.length === 0}
            onClick={() =>
              downloadCsv(
                `procurement-analytics-${companyCode}.csv`,
                ["공급사코드", "공급사명", "PO건수", "발주금액"],
                byVendor.map((v) => [v.vendorCode, v.vendorName, v.poCount, v.totalAmount]),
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

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div className="text-[11px] text-slate-500">공급업체 평균 평가점수</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-tabactive">
            {data?.avgVendorScore ?? 0}점 <span className="text-xs font-normal text-slate-400">({data?.vendorEvalCount ?? 0}건)</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div className="text-[11px] text-slate-500">수입 통관 신고 건수</div>
          <div className="mt-1 text-lg font-bold tabular-nums">{data?.customsCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
          <div className="text-[11px] text-slate-500">누적 착지가격 합계 (통화 혼합 참고)</div>
          <div className="mt-1 text-lg font-bold tabular-nums">{fmt(data?.totalLandedCost)}</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-bold text-slate-700">공급사별 발주 금액 비중</div>
        {byVendor.length === 0 ? (
          <div className="py-3 text-center text-[11px] text-slate-400">
            {token ? "집계할 발주 데이터가 없습니다." : "로그인 후 조회 가능합니다."}
          </div>
        ) : (
          byVendor.map((v) => {
            const pct = Math.min(100, Math.round((Number(v.totalAmount ?? 0) / maxVendorAmt) * 100));
            return (
              <div key={v.vendorCode} className="space-y-0.5 text-xs">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-slate-800">{v.vendorName} <span className="font-mono text-slate-400">({v.vendorCode})</span></span>
                  <span className="font-mono text-slate-600">{v.poCount}건 · <b>{fmt(v.totalAmount)}</b></span>
                </div>
                <div className="h-2 w-full rounded bg-slate-100">
                  <div className="h-2 rounded bg-tabactive" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-200 p-3">
          <div className="mb-1.5 text-[11px] font-bold text-slate-700">통화별 발주</div>
          {byCurrency.map((c) => (
            <div key={c.currency} className="flex justify-between py-0.5 text-[11px]">
              <span className="font-mono font-semibold">{c.currency}</span>
              <span className="font-mono">{c.poCount}건 · {fmt(c.totalAmount)}</span>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200 p-3">
          <div className="mb-1.5 text-[11px] font-bold text-slate-700">내수 vs 수입 PO</div>
          {byPoType.map((t) => (
            <div key={t.poType} className="flex justify-between py-0.5 text-[11px]">
              <span className="font-semibold">{t.poType}</span>
              <span className="font-mono">{t.count}건</span>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-slate-200 p-3">
          <div className="mb-1.5 text-[11px] font-bold text-slate-700">PR 상태 분포</div>
          {byPrStatus.map((s) => (
            <div key={s.status} className="flex justify-between py-0.5 text-[11px]">
              <span className="font-semibold">{s.status}</span>
              <span className="font-mono">{s.count}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PriceConditionPanel({
  token,
  companyCode,
  pricePolicies,
  itemsRef,
  customers,
}: {
  token: string | null;
  companyCode: string;
  pricePolicies: any[];
  itemsRef: any[];
  customers: any[];
}) {
  const [tiers, setTiers] = useState<any[]>([]);
  const [policyId, setPolicyId] = useState("");
  const [minQty, setMinQty] = useState("10");
  const [discountPct, setDiscountPct] = useState("5");
  const [promoCode, setPromoCode] = useState("");
  const [simItemId, setSimItemId] = useState("");
  const [simCustomerId, setSimCustomerId] = useState("");
  const [simQty, setSimQty] = useState("50");
  const [simResult, setSimResult] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ items?: any[] }>(
        `/api/v1/sales/price-conditions?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setTiers(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addTier(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const pid = policyId || pricePolicies[0]?.id;
    if (!pid) return setMsg("가격정책을 먼저 선택하세요.");
    setMsg("");
    try {
      await erpFetch(
        "/api/v1/sales/price-conditions",
        {
          method: "POST",
          body: JSON.stringify({
            pricePolicyId: pid,
            minQty: Number(minQty || 0),
            discountPct: Number(discountPct || 0),
            promoCode: promoCode.trim() || null,
          }),
        },
        token,
      );
      setMsg("수량 구간 할인 조건 등록 완료");
      setPromoCode("");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  async function simulate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const item = simItemId || itemsRef[0]?.itemId;
    if (!item) return setMsg("시뮬레이션할 품목을 선택하세요.");
    setMsg("");
    try {
      const res = await erpFetch<any>(
        "/api/v1/sales/price-simulate",
        {
          method: "POST",
          body: JSON.stringify({
            companyCode,
            customerId: simCustomerId || null,
            itemId: item,
            qty: Number(simQty || 1),
          }),
        },
        token,
      );
      setSimResult(res);
    } catch (err) {
      setSimResult(null);
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          수량 구간 할인 조건 · 실시간 단가 시뮬레이터 (VK11 · Batch 1)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {tiers.length}건
          </span>
        </h3>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
        >
          새로고침
        </button>
      </div>

      {/* Condition Tier Create */}
      <form onSubmit={(e) => void addTier(e)} className="grid grid-cols-2 gap-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-[11px] md:grid-cols-5">
        <select value={policyId} onChange={(e) => setPolicyId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">가격정책 선택</option>
          {pricePolicies.map((p) => (
            <option key={p.id} value={p.id}>
              {String(p.itemId).slice(0, 8)} · {fmt(p.unitPrice)} {p.currency}
            </option>
          ))}
        </select>
        <input type="number" min="0" value={minQty} onChange={(e) => setMinQty(e.target.value)} placeholder="최소수량" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" min="0" max="100" step="0.5" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} placeholder="할인율(%)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="프로모션 코드" className="rounded border border-slate-300 bg-white px-2 py-1" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1 font-semibold text-white disabled:opacity-50">
          조건 등록
        </button>
      </form>

      {/* Live Price Simulator */}
      <form onSubmit={(e) => void simulate(e)} className="grid grid-cols-2 gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 text-[11px] md:grid-cols-4">
        <select value={simItemId} onChange={(e) => setSimItemId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">품목 선택</option>
          {itemsRef.map((it) => (
            <option key={it.itemId} value={it.itemId}>
              {it.itemCode} {it.itemName}
            </option>
          ))}
        </select>
        <select value={simCustomerId} onChange={(e) => setSimCustomerId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">고객 (전체/공통)</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.customerName}
            </option>
          ))}
        </select>
        <input type="number" min="1" value={simQty} onChange={(e) => setSimQty(e.target.value)} placeholder="주문수량" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <button type="submit" disabled={!token} className="rounded bg-emerald-600 px-3 py-1 font-semibold text-white disabled:opacity-50">
          단가 시뮬레이션
        </button>
      </form>

      {simResult && (
        <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            기준단가 <b>{fmt(simResult.baseUnitPrice)} {simResult.currency}</b>
            {" · "}할인 <b>{simResult.discountPct}%</b>{simResult.promoCode ? ` (${simResult.promoCode})` : ""}
            {" · "}최종단가 <b className="text-emerald-700">{fmt(simResult.netUnitPrice)} {simResult.currency}</b>
          </span>
          <span className="font-mono font-bold text-slate-900">
            총 금액 ({simResult.qty}개): {fmt(simResult.lineTotal)} {simResult.currency}
          </span>
        </div>
      )}

      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">품목코드</th>
              <th className="py-1.5 pr-2 text-right">기준단가</th>
              <th className="py-1.5 pr-2 text-right">최소수량</th>
              <th className="py-1.5 pr-2 text-right">할인율</th>
              <th className="py-1.5 pr-2 text-right">적용단가</th>
              <th className="py-1.5">프로모션</th>
            </tr>
          </thead>
          <tbody>
            {tiers.map((t) => (
              <tr key={t.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono text-[11px] font-semibold">{t.itemCode}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(t.baseUnitPrice)} {t.currency}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(t.minQty)} 이상</td>
                <td className="py-1.5 pr-2 text-right font-mono font-semibold text-rose-600">{t.discountPct}%</td>
                <td className="py-1.5 pr-2 text-right font-mono font-bold text-emerald-700">{fmt(t.netUnitPrice)} {t.currency}</td>
                <td className="py-1.5 font-mono text-[11px] text-slate-600">{t.promoCode ?? "-"}</td>
              </tr>
            ))}
            {tiers.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-center text-[11px] text-slate-400">
                  {token ? "등록된 수량 구간 할인 조건이 없습니다." : "로그인 후 조회 가능합니다."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
