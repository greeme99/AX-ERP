// Wave U~X UI Panels: Bank Reconciliation (FF67), PPV & Std Cost Revision Simulator,
// Alert Center Read/Snooze, Intercompany Balance Reconciliation & Consolidated Cashflow
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

interface BaseProps {
  token: string | null;
  companyCode: string;
}

export function BankReconcilePanel({ token, companyCode }: BaseProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [txType, setTxType] = useState("DEPOSIT");
  const [amount, setAmount] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/bank-tx?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !amount) return;
    try {
      setMsg("");
      const res = await erpFetch<any>("/api/v1/finance/bank-tx", {
        method: "POST",
        body: JSON.stringify({ companyCode, txType, amount: Number(amount), counterparty: counterparty.trim() || undefined }),
      }, token);
      const hint = res.suggestedEntryId ? ` · 매칭 후보 ${res.suggestedEntryType} 발견` : "";
      setMsg(`등록 완료: ${res.txNo}${hint}`);
      setAmount("");
      setCounterparty("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">은행 입출금 거래 대사 (Wave U · FF67)</h3>
      <form onSubmit={submit} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
        <select value={txType} onChange={(e) => setTxType(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
          <option value="DEPOSIT">DEPOSIT (입금 → AR 매칭)</option>
          <option value="WITHDRAW">WITHDRAW (출금 → AP 매칭)</option>
        </select>
        <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="거래 금액" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="거래처명" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">은행 거래 등록</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">거래번호</th><th className="px-2 py-1.5">구분</th><th className="px-2 py-1.5">거래처</th><th className="px-2 py-1.5 text-right">금액</th><th className="px-2 py-1.5">대사상태</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.txNo}</td>
                <td className="px-2 py-1.5">{r.txType}</td>
                <td className="px-2 py-1.5">{r.counterparty ?? "-"}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.amount)}</td>
                <td className="px-2 py-1.5"><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${r.matchStatus === "MATCHED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{r.matchStatus}</span></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-center text-[11px] text-slate-400">등록된 은행 거래가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PpvSimulatorPanel({ token, companyCode }: BaseProps) {
  const [ppv, setPpv] = useState<{ count: number; totalPpv: number; items: any[] } | null>(null);
  const [stdCost, setStdCost] = useState("10000");
  const [pct, setPct] = useState("5");
  const [qty, setQty] = useState("1000");
  const [sim, setSim] = useState<any>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(`/api/v1/costing/ppv?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setPpv(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runSim(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>("/api/v1/costing/std-revise-simulate", {
        method: "POST",
        body: JSON.stringify({ currentStdCost: Number(stdCost), priceChangePct: Number(pct), annualQty: Number(qty) }),
      }, token);
      setSim(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-900">원자재 PPV 분석 · 표준원가 개정 시뮬레이터 (Wave V)</h3>
          <p className="text-[11px] text-slate-500">조회 건수 {ppv?.count ?? 0}건 · 총 매입단가차이(PPV) <b className="tabular-nums">{fmt(ppv?.totalPpv)}</b></p>
        </div>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <form onSubmit={runSim} className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-4">
        <input type="number" value={stdCost} onChange={(e) => setStdCost(e.target.value)} placeholder="현재 표준원가" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="단가 변동률 (%)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="연간 소요수량" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">개정 시뮬레이션</button>
      </form>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      {sim && (
        <div className="rounded border border-blue-200 bg-blue-50 p-2 text-[11px]">
          개정 예상 표준원가: <b>{fmt(sim.revisedStdCost)}</b> (단가 증감 <b>{fmt(sim.unitDelta)}</b>) · 연간 영향금액: <b>{fmt(sim.annualImpact)}</b>
        </div>
      )}
    </div>
  );
}

const DEFAULT_ALERTS = [
  { key: "ALT_3WAY_HOLD", label: "3-Way Match 가격/수량 Hold 점검" },
  { key: "ALT_RES_MES", label: "출하 LOT 예약 · MES 미연결 확인" },
  { key: "ALT_PERIOD_CLOSE", label: "월말마감 체크리스트 완료 여부" },
];

export function AlertCenterPanel({ token, companyCode }: BaseProps) {
  const [states, setStates] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/dashboard/alert-states?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      const map: Record<string, string> = {};
      (res ?? []).forEach((r) => { map[r.alertKey] = r.state; });
      setStates(map);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setState(alertKey: string, state: string) {
    if (!token) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/dashboard/alert-states", {
        method: "POST",
        body: JSON.stringify({ alertKey, companyCode, state }),
      }, token);
      setStates((prev) => ({ ...prev, [alertKey]: state }));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">알림센터 읽음 · 보류(Snooze) 관리 (Wave W)</h3>
        {msg && <span className="text-[11px] text-red-600">{msg}</span>}
      </div>
      <div className="space-y-1.5">
        {DEFAULT_ALERTS.map((a) => {
          const st = states[a.key] ?? "OPEN";
          return (
            <div key={a.key} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 px-3 py-2 text-xs">
              <div className="flex items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${st === "ACK" ? "bg-emerald-100 text-emerald-800" : st === "SNOOZE" ? "bg-slate-200 text-slate-700" : "bg-amber-100 text-amber-800"}`}>{st}</span>
                <span>{a.label}</span>
              </div>
              <div className="flex gap-1.5">
                <button type="button" disabled={!token} onClick={() => void setState(a.key, "ACK")} className="rounded border border-emerald-300 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 disabled:opacity-50">읽음</button>
                <button type="button" disabled={!token} onClick={() => void setState(a.key, "SNOOZE")} className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-600 disabled:opacity-50">보류</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function IcReconcileCashflowPanel({ token, companyCode }: BaseProps) {
  const [ic, setIc] = useState<any>(null);
  const [cf, setCf] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [icRes, cfRes] = await Promise.all([
        erpFetch<any>("/api/v1/finance/ic-reconcile", {}, token),
        erpFetch<any>(`/api/v1/finance/consolidated-cashflow?companyCode=${encodeURIComponent(companyCode)}`, {}, token),
      ]);
      setIc(icRes);
      setCf(cfRes);
    } catch {
      // keep silent when unauthenticated
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">내부거래 잔액 대사 · 연결 현금흐름 요약 (Wave X)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-6">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">내부거래 총액</div><div className="font-bold tabular-nums">{fmt(ic?.grossIntercompanyAmount)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">제거분개 합계</div><div className="font-bold tabular-nums text-emerald-900">{fmt(ic?.eliminatedAmount)}</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">미제거 잔액</div><div className="font-bold tabular-nums text-amber-900">{fmt(ic?.uneliminatedBalance)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2"><div className="text-[10px] text-blue-700">AR 현금유입</div><div className="font-bold tabular-nums text-blue-900">{fmt(cf?.arInflow)}</div></div>
        <div className="rounded border border-rose-200 bg-rose-50 p-2"><div className="text-[10px] text-rose-700">AP 현금유출</div><div className="font-bold tabular-nums text-rose-900">{fmt(cf?.apOutflow)}</div></div>
        <div className="rounded border border-indigo-200 bg-indigo-50 p-2"><div className="text-[10px] text-indigo-700">순 영업현금흐름</div><div className="font-bold tabular-nums text-indigo-900">{fmt(cf?.netOperatingCashflow)}</div></div>
      </div>
    </div>
  );
}
