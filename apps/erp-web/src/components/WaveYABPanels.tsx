// Wave Y~AB UI Panels: Credit Limit Gate (FD32), Dept Budget Control (B/A), Customs HS Code Master (LE-003)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

interface BaseProps {
  token: string | null;
  companyCode: string;
  periodKey: string;
}

export function CreditLimitPanel({ token, companyCode }: Omit<BaseProps, "periodKey">) {
  const [rows, setRows] = useState<any[]>([]);
  const [customerCode, setCustomerCode] = useState("");
  const [limit, setLimit] = useState("10000000");
  const [checkAmt, setCheckAmt] = useState("5000000");
  const [result, setResult] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/sales/credit-limits?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !customerCode.trim()) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/sales/credit-limits", {
        method: "POST",
        body: JSON.stringify({ companyCode, customerCode: customerCode.trim(), creditLimit: Number(limit || 0) }),
      }, token);
      setMsg("여신한도 저장 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function check() {
    if (!token || !customerCode.trim()) return;
    try {
      const res = await erpFetch<any>("/api/v1/sales/credit-check", {
        method: "POST",
        body: JSON.stringify({ companyCode, customerCode: customerCode.trim(), orderAmount: Number(checkAmt || 0) }),
      }, token);
      setResult(res);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">고객 여신한도 · 초과 수주 차단 게이트 (Wave Y · FD32)</h3>
      <form onSubmit={save} className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-5">
        <input value={customerCode} onChange={(e) => setCustomerCode(e.target.value)} placeholder="고객코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="여신한도" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={checkAmt} onChange={(e) => setCheckAmt(e.target.value)} placeholder="검증 수주액" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">한도 저장</button>
        <button type="button" disabled={!token} onClick={() => void check()} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">여신 체크</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      {result && (
        <div className={`mb-2 rounded border px-3 py-1.5 text-[11px] font-semibold ${result.decision === "BLOCKED" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
          판정: {result.decision} · 예상 익스포저 {fmt(result.projectedExposure)} / 한도 {fmt(result.creditLimit)}
        </div>
      )}
      <div className="text-[11px] text-slate-500">등록된 여신한도 고객: <b className="tabular-nums">{rows.length}건</b></div>
    </div>
  );
}

export function BudgetControlPanel({ token, companyCode, periodKey }: BaseProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [deptCode, setDeptCode] = useState("PROD");
  const [budgetAmt, setBudgetAmt] = useState("50000000");
  const [spentAmt, setSpentAmt] = useState("30000000");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/budgets?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !deptCode.trim()) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/finance/budgets", {
        method: "POST",
        body: JSON.stringify({ companyCode, deptCode: deptCode.trim(), periodKey, budgetAmount: Number(budgetAmt || 0), spentAmount: Number(spentAmt || 0) }),
      }, token);
      setMsg("부서 예산 저장 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">부서별 예산 대 실적 집행률 통제 (Wave Z · {periodKey})</h3>
      <form onSubmit={save} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
        <input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="부서코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={budgetAmt} onChange={(e) => setBudgetAmt(e.target.value)} placeholder="편성예산" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={spentAmt} onChange={(e) => setSpentAmt(e.target.value)} placeholder="집행실적" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">예산 저장</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">부서</th><th className="px-2 py-1.5 text-right">편성</th><th className="px-2 py-1.5 text-right">집행</th><th className="px-2 py-1.5 text-right">잔액</th><th className="px-2 py-1.5 text-right">집행률</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-medium">{r.deptCode}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.budgetAmount)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.spentAmount)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.remainingAmount)}</td>
                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{r.executionRatePct}%</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-center text-[11px] text-slate-400">편성된 부서 예산이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomsHsPanel({ token, companyCode }: Omit<BaseProps, "periodKey">) {
  const [rows, setRows] = useState<any[]>([]);
  const [itemCode, setItemCode] = useState("");
  const [hsCode, setHsCode] = useState("8542.31-0000");
  const [origin, setOrigin] = useState("KR");
  const [tariff, setTariff] = useState("0");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/logistics/hs-codes?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !itemCode.trim() || !hsCode.trim()) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/logistics/hs-codes", {
        method: "POST",
        body: JSON.stringify({ companyCode, itemCode: itemCode.trim(), hsCode: hsCode.trim(), originCountry: origin.trim(), tariffRatePct: Number(tariff || 0), clearanceStatus: "READY" }),
      }, token);
      setMsg("HS Code 마스터 저장 완료");
      setItemCode("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">HS Code · 원산지 마스터 · 통관 체크리스트 (Wave AB · LE-003)</h3>
      <form onSubmit={save} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-5">
        <input value={itemCode} onChange={(e) => setItemCode(e.target.value)} placeholder="품목코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={hsCode} onChange={(e) => setHsCode(e.target.value)} placeholder="HS Code" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="원산지(KR)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={tariff} onChange={(e) => setTariff(e.target.value)} placeholder="관세율(%)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">HS Code 저장</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">품목</th><th className="px-2 py-1.5">HS Code</th><th className="px-2 py-1.5">원산지</th><th className="px-2 py-1.5 text-right">관세율</th><th className="px-2 py-1.5">통관상태</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-medium">{r.itemCode}</td>
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.hsCode}</td>
                <td className="px-2 py-1.5">{r.originCountry}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.tariffRatePct}%</td>
                <td className="px-2 py-1.5"><span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">{r.clearanceStatus}</span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-center text-[11px] text-slate-400">등록된 HS Code가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
