// Wave AK~AN UI Panels: Master Change Request Queue, Equipment Depreciation Allocation, Tax Code Master
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ChangeRequestPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/system/change-requests?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, decision: "APPROVED" | "REJECTED") {
    if (!token) return;
    try {
      await erpFetch(`/api/v1/system/change-requests/${id}/decide`, { method: "POST", body: JSON.stringify({ decision }) }, token);
      setMsg(`처리 완료: ${decision}`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">중요 기준정보 변경 요청(Change Request) 승인 큐 (Wave AK)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="space-y-1.5 text-xs">
        {rows.slice(0, 5).map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 px-3 py-1.5">
            <span><b className="font-mono">{r.requestNo}</b> · {r.entityType}({r.entityKey}).{r.fieldName} → <b>{r.newValue}</b></span>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">{r.status}</span>
              {r.status === "PENDING" && (
                <>
                  <button type="button" onClick={() => void decide(r.id, "APPROVED")} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white">승인</button>
                  <button type="button" onClick={() => void decide(r.id, "REJECTED")} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] text-white">반려</button>
                </>
              )}
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="text-[11px] text-slate-400">대기 중인 변경 요청이 없습니다.</div>}
      </div>
    </div>
  );
}

export function EquipmentAllocPanel({ token }: { token: string | null }) {
  const [totalDep, setTotalDep] = useState("1000000");
  const [res, setRes] = useState<any>(null);

  async function calc(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      setRes(await erpFetch<any>("/api/v1/costing/equipment-allocate", {
        method: "POST",
        body: JSON.stringify({
          totalDepreciation: Number(totalDep || 0),
          workcenters: [
            { workcenter: "SMT-1", runHours: 160, capacityHours: 200 },
            { workcenter: "ASSY-1", runHours: 140, capacityHours: 200 },
          ],
        }),
      }, token));
    } catch {
      // silent
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">설비·금형 상각비 작업장별 배부 · 가동률 리포트 (Wave AL)</h3>
      <form onSubmit={calc} className="mb-2 flex flex-wrap gap-2">
        <input type="number" value={totalDep} onChange={(e) => setTotalDep(e.target.value)} placeholder="총 상각비" className="w-44 rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">작업장 배부 실행</button>
      </form>
      {res?.workcenters && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          {res.workcenters.map((w: any) => (
            <div key={w.workcenter} className="rounded border border-slate-200 bg-slate-50 p-2">
              <b>{w.workcenter}</b> — 가동률 <b>{w.utilizationPct}%</b> · 배부상각비 <b>{fmt(w.allocatedDepreciation)}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TaxCodeMasterPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [taxCode, setTaxCode] = useState("KR_VAT_10");
  const [country, setCountry] = useState("KR");
  const [rate, setRate] = useState("10");
  const [desc, setDesc] = useState("국내 일반과세 부가세 10%");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/tax-codes?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !taxCode.trim()) return;
    try {
      await erpFetch("/api/v1/finance/tax-codes", {
        method: "POST",
        body: JSON.stringify({ companyCode, taxCode: taxCode.trim(), countryCode: country.trim(), ratePct: Number(rate || 0), description: desc.trim() }),
      }, token);
      setMsg("세금코드 저장 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">거점별 세금코드 매핑 마스터 (Wave AN · KR_VAT_10 우선)</h3>
      <form onSubmit={save} className="mb-2 grid grid-cols-1 gap-2 md:grid-cols-5">
        <input value={taxCode} onChange={(e) => setTaxCode(e.target.value)} placeholder="세금코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="국가(KR)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="세율(%)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="설명" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">저장</button>
      </form>
      {msg && <div className="mb-1 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="text-[11px] text-slate-500">등록 세금코드: <b className="tabular-nums">{rows.length}건</b></div>
    </div>
  );
}
