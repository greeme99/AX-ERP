// Wave AC~AF UI Panels: Contract Price Validity, Inventory Aging Allowance, ApiHealthBadge, FX Sensitivity Simulator
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { API_BASE, erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ApiHealthBadge() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    const ping = async () => {
      try {
        const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
        if (alive) setOk(res.ok);
      } catch {
        if (alive) setOk(false);
      }
    };
    void ping();
    const t = setInterval(() => void ping(), 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return (
    <span
      title="Rust ERP Core API (:4020) 실시간 헬스 상태"
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
        ok === null
          ? "border-slate-300 bg-slate-100 text-slate-600"
          : ok
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${ok === null ? "bg-slate-400" : ok ? "bg-emerald-500" : "bg-red-500"}`} />
      {ok === null ? ":4020 점검중" : ok ? ":4020 OK" : ":4020 ERR"}
    </span>
  );
}

export function ContractPricePanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [cust, setCust] = useState("");
  const [item, setItem] = useState("");
  const [price, setPrice] = useState("10000");
  const [validFrom, setValidFrom] = useState("2026-01-01");
  const [validTo, setValidTo] = useState("2026-12-31");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/sales/contract-prices?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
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
    if (!token || !cust.trim() || !item.trim()) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/sales/contract-prices", {
        method: "POST",
        body: JSON.stringify({ companyCode, customerCode: cust.trim(), itemCode: item.trim(), unitPrice: Number(price || 0), validFrom, validTo }),
      }, token);
      setMsg("계약 단가 등록 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">계약·단가 유효기간 관리 & 만료 경보 (Wave AC)</h3>
      <form onSubmit={save} className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-6">
        <input value={cust} onChange={(e) => setCust(e.target.value)} placeholder="고객코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="품목코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="계약단가" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">등록</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="text-[11px] text-slate-500">등록 계약 단가: <b className="tabular-nums">{rows.length}건</b></div>
    </div>
  );
}

export function AgingAllowancePanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/inventory/aging-allowance", {}, token));
    } catch {
      // silent
    }
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">장기체화 재고 연령 · 평가충당금 추정 (Wave AD)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-5">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">0~30일 (0%)</div><div className="font-bold tabular-nums">{fmt(data?.buckets?.days0To30)}</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">31~90일 (5%)</div><div className="font-bold tabular-nums">{fmt(data?.buckets?.days31To90)}</div></div>
        <div className="rounded border border-rose-200 bg-rose-50 p-2"><div className="text-[10px] text-rose-700">90일+ (20%)</div><div className="font-bold tabular-nums">{fmt(data?.buckets?.days90Plus)}</div></div>
        <div className="rounded border border-indigo-200 bg-indigo-50 p-2"><div className="text-[10px] text-indigo-700">추정 충당금</div><div className="font-bold tabular-nums">{fmt(data?.estimatedAllowance)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">순실현가능가액</div><div className="font-bold tabular-nums">{fmt(data?.netRealizableValue)}</div></div>
      </div>
    </div>
  );
}

export function FxSensitivityPanel({ token }: { token: string | null }) {
  const [exposure, setExposure] = useState("100000");
  const [rate, setRate] = useState("1350");
  const [res, setRes] = useState<any>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      setRes(await erpFetch<any>("/api/v1/finance/fx-sensitivity", {
        method: "POST",
        body: JSON.stringify({ foreignExposure: Number(exposure || 0), baseRate: Number(rate || 1) }),
      }, token));
    } catch {
      // silent
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">다법인 환율 변동 민감도(±5% / ±10%) 시뮬레이터 (Wave AF)</h3>
      <form onSubmit={run} className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-3">
        <input type="number" value={exposure} onChange={(e) => setExposure(e.target.value)} placeholder="외화 노출액 (USD)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="기준 환율 (KRW)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">민감도 계산</button>
      </form>
      {res?.scenarios && (
        <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
          {res.scenarios.map((s: any) => (
            <div key={s.shockPct} className="rounded border border-slate-200 bg-slate-50 p-1.5">
              <div className="font-semibold">{s.shockPct > 0 ? `+${s.shockPct}%` : `${s.shockPct}%`}</div>
              <div className="tabular-nums text-slate-500">{fmt(s.rate)}</div>
              <div className={`font-bold tabular-nums ${Number(s.pnlImpact) >= 0 ? "text-emerald-700" : "text-rose-700"}`}>{fmt(s.pnlImpact)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
