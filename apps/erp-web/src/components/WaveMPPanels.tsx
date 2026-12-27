// Wave M~P UI Panels: Reservation/MES Console, AR/AP Clearing, Closing Checklist,
// BOM Cost Roll-up, Monthly Inventory Ledger, Intercompany Elimination, KR_VAT_10 Return Summary
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

interface BaseProps {
  token: string | null;
  companyCode: string;
  periodKey: string;
}

export function ReservationMesConsole({ token, companyCode }: Omit<BaseProps, "periodKey">) {
  const [data, setData] = useState<{ summary: { total: number; matched: number; mismatch: number }; items: any[] } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>(`/api/v1/logistics/reservation-reconcile?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-slate-900">출하 LOT 예약 · MES 연계 정합성 콘솔 (Wave M/O · 0020~0022)</h3>
          <p className="text-[11px] text-slate-500">예약량 · 출고량 · MES Shipment ID 링크 일치 여부 실시간 대사</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!data?.items?.length}
            onClick={() =>
              data?.items &&
              downloadCsv(
                "reservation_mes_reconcile.csv",
                ["품목", "창고", "요청수량", "출고수량", "예약상태", "MES Shipment ID", "대사상태"],
                data.items.map((r) => [r.itemCode, r.warehouseCode, r.requestedQty, r.issuedQty, r.status, r.mesShipmentId ?? "", r.reconcileStatus]),
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            CSV
          </button>
          <button type="button" onClick={() => void load()} className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white">
            새로고침
          </button>
        </div>
      </div>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      <div className="mb-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded border border-slate-200 bg-slate-50 p-2.5">전체 예약 <b className="ml-1 tabular-nums">{data?.summary.total ?? 0}건</b></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-800">정합 일치 <b className="ml-1 tabular-nums">{data?.summary.matched ?? 0}건</b></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2.5 text-amber-800">불일치/미연결 <b className="ml-1 tabular-nums">{data?.summary.mismatch ?? 0}건</b></div>
      </div>
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr>
              <th className="px-2.5 py-1.5">품목</th>
              <th className="px-2.5 py-1.5">창고</th>
              <th className="px-2.5 py-1.5 text-right">예약/출고</th>
              <th className="px-2.5 py-1.5">MES Shipment ID</th>
              <th className="px-2.5 py-1.5">상태</th>
              <th className="px-2.5 py-1.5">대사판정</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((r) => (
              <tr key={r.reservationId} className="border-t border-slate-100">
                <td className="px-2.5 py-1.5 font-medium">{r.itemCode}</td>
                <td className="px-2.5 py-1.5">{r.warehouseCode}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{r.requestedQty} / {r.issuedQty}</td>
                <td className="px-2.5 py-1.5 font-mono text-[11px]">{r.mesShipmentId ?? "-"}</td>
                <td className="px-2.5 py-1.5">{r.status}</td>
                <td className="px-2.5 py-1.5">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${r.reconcileStatus === "OK" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                    {r.reconcileStatus}
                  </span>
                </td>
              </tr>
            ))}
            {(!data || data.items.length === 0) && (
              <tr><td colSpan={6} className="px-3 py-4 text-center text-[11px] text-slate-400">등록된 출하 LOT 예약 데이터가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClosingChecklistPanel({ token, companyCode, periodKey }: BaseProps) {
  const [data, setData] = useState<{ summary: { done: number; total: number; readyToClose: boolean }; items: any[] } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>(`/api/v1/finance/closing-checklist?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(item: any) {
    if (!token) return;
    const nextStatus = item.status === "DONE" ? "PENDING" : "DONE";
    try {
      setErr("");
      await erpFetch("/api/v1/finance/closing-checklist", {
        method: "POST",
        body: JSON.stringify({ companyCode, periodKey, checkCode: item.checkCode, status: nextStatus }),
      }, token);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-900">월말마감 체크리스트 (Wave M · {companyCode} / {periodKey})</h3>
          <p className="text-[11px] text-slate-500">완료 {data?.summary.done ?? 0} / {data?.summary.total ?? 5} · {data?.summary.readyToClose ? "마감 잠금 준비 완료" : "미결 점검 항목 남음"}</p>
        </div>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      <div className="space-y-1.5">
        {(data?.items ?? []).map((item) => (
          <div key={item.checkCode} className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">{item.category}</span>
              <span className="font-medium text-slate-800">{item.title}</span>
            </div>
            <button
              type="button"
              onClick={() => void toggle(item)}
              className={`rounded px-2.5 py-1 text-[11px] font-semibold ${item.status === "DONE" ? "bg-emerald-600 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              {item.status === "DONE" ? "완료" : "점검 완료"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArApClearingPanel({ token, companyCode, periodKey }: BaseProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [entryType, setEntryType] = useState("AR");
  const [entryId, setEntryId] = useState("");
  const [amount, setAmount] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/clearing?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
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
    if (!token || !entryId.trim() || !amount) return;
    try {
      setMsg("");
      const res = await erpFetch<any>("/api/v1/finance/clearing", {
        method: "POST",
        body: JSON.stringify({ companyCode, periodKey, entryType, entryId: entryId.trim(), clearedAmount: Number(amount) }),
      }, token);
      setMsg(`반제 완료: ${res.clearingNo} (잔액 ${fmt(res.remainingAmount)})`);
      setEntryId("");
      setAmount("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">AR/AP 반제(Clearing) 원장 (Wave M · F-32/F-44)</h3>
      <form onSubmit={submit} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
        <select value={entryType} onChange={(e) => setEntryType(e.target.value)} className="rounded border border-slate-300 px-2 py-1.5 text-xs">
          <option value="AR">AR (매출채권)</option>
          <option value="AP">AP (매입채무)</option>
        </select>
        <input value={entryId} onChange={(e) => setEntryId(e.target.value)} placeholder="항목 UUID" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="반제 금액" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">반제 등록</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2.5 py-1.5">반제번호</th><th className="px-2.5 py-1.5">유형</th><th className="px-2.5 py-1.5 text-right">반제금액</th><th className="px-2.5 py-1.5">통화</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2.5 py-1.5 font-mono text-[11px]">{r.clearingNo}</td>
                <td className="px-2.5 py-1.5">{r.entryType}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{fmt(r.clearedAmount)}</td>
                <td className="px-2.5 py-1.5">{r.currency}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-3 text-center text-[11px] text-slate-400">반제 이력이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VatSummaryPanel({ token, companyCode, periodKey }: BaseProps) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>(`/api/v1/finance/vat-return?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">국내 부가세 신고 집계표 (Wave P · KR_VAT_10 · {periodKey})</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-5">
        <div className="rounded border border-slate-200 bg-slate-50 p-2.5"><div className="text-[11px] text-slate-500">매출 공급가액</div><div className="mt-0.5 font-bold tabular-nums">{fmt(data?.salesSupplyAmount)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2.5"><div className="text-[11px] text-blue-700">매출세액 (10%)</div><div className="mt-0.5 font-bold tabular-nums text-blue-900">{fmt(data?.outputVat)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2.5"><div className="text-[11px] text-slate-500">매입 공급가액</div><div className="mt-0.5 font-bold tabular-nums">{fmt(data?.purchaseSupplyAmount)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2.5"><div className="text-[11px] text-emerald-700">매입세액 (10%)</div><div className="mt-0.5 font-bold tabular-nums text-emerald-900">{fmt(data?.inputVat)}</div></div>
        <div className="rounded border border-indigo-200 bg-indigo-50 p-2.5"><div className="text-[11px] text-indigo-700">납부(환급) 예상</div><div className="mt-0.5 font-bold tabular-nums text-indigo-900">{fmt(data?.netVatPayable)}</div></div>
      </div>
    </div>
  );
}

export function IcEliminationPanel({ token, periodKey }: Omit<BaseProps, "companyCode">) {
  const [rows, setRows] = useState<any[]>([]);
  const [pairId, setPairId] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/ic-elimination?periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !pairId.trim()) return;
    try {
      setMsg("");
      const res = await erpFetch<any>("/api/v1/finance/ic-elimination", {
        method: "POST",
        body: JSON.stringify({ pairId: pairId.trim(), periodKey }),
      }, token);
      setMsg(`제거분개 생성 완료: ${res.eliminationNo} (${fmt(res.eliminatedAmount)} ${res.currency})`);
      setPairId("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">다법인 내부거래 제거분개 (Wave P · IC Elimination · {periodKey})</h3>
      <form onSubmit={submit} className="mb-3 flex flex-wrap gap-2">
        <input value={pairId} onChange={(e) => setPairId(e.target.value)} placeholder="intercompany_pairs UUID" className="min-w-[240px] flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">제거분개 생성</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2.5 py-1.5">제거번호</th><th className="px-2.5 py-1.5">매출→매입법인</th><th className="px-2.5 py-1.5 text-right">상계금액</th><th className="px-2.5 py-1.5">상태</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2.5 py-1.5 font-mono text-[11px]">{r.eliminationNo}</td>
                <td className="px-2.5 py-1.5">{r.sellerCompanyCode} → {r.buyerCompanyCode}</td>
                <td className="px-2.5 py-1.5 text-right tabular-nums">{fmt(r.eliminatedAmount)} {r.currency}</td>
                <td className="px-2.5 py-1.5">{r.status}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-3 text-center text-[11px] text-slate-400">생성된 내부거래 제거분개가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BomRollupPanel({ token, companyCode, periodKey }: BaseProps) {
  const [parentItemId, setParentItemId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [err, setErr] = useState("");

  async function run(apply: boolean) {
    if (!token || !parentItemId.trim()) return;
    try {
      setErr("");
      const res = await erpFetch<any>("/api/v1/costing/bom-rollup", {
        method: "POST",
        body: JSON.stringify({ companyCode, periodKey, parentItemId: parentItemId.trim(), apply }),
      }, token);
      setResult(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">BOM 다단계 표준원가 Roll-up (Wave N · CK11N)</h3>
      <div className="mb-3 flex flex-wrap gap-2">
        <input value={parentItemId} onChange={(e) => setParentItemId(e.target.value)} placeholder="모품목 UUID (parentItemId)" className="min-w-[240px] flex-1 rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="button" disabled={!token} onClick={() => void run(false)} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50">시뮬레이션</button>
        <button type="button" disabled={!token} onClick={() => void run(true)} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">표준원가 반영</button>
      </div>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      {result && (
        <div className="space-y-2 text-xs">
          <div className="rounded border border-blue-200 bg-blue-50 p-2.5">
            적산 재료비: <b>{fmt(result.rolledMatCost)}</b> · 노무비: <b>{fmt(result.laborCost)}</b> · 경비: <b>{fmt(result.ohCost)}</b> · 표준원가: <b>{fmt(result.prevTotalStdCost)} → {fmt(result.newTotalStdCost)}</b> ({result.applied ? "반영됨" : "시뮬레이션"})
          </div>
          {(result.components ?? []).length > 0 && (
            <div className="overflow-x-auto rounded border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-600">
                  <tr><th className="px-2 py-1">자재코드</th><th className="px-2 py-1">Level</th><th className="px-2 py-1 text-right">소요량</th><th className="px-2 py-1 text-right">단가</th><th className="px-2 py-1 text-right">금액</th></tr>
                </thead>
                <tbody>
                  {result.components.map((c: any, idx: number) => (
                    <tr key={idx} className="border-t border-slate-100">
                      <td className="px-2 py-1">{c.componentCode}</td>
                      <td className="px-2 py-1">L{c.level}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{c.qtyPer}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{fmt(c.unitCost)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{fmt(c.extendedCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MonthlyInventoryLedgerPanel({ token, periodKey }: Omit<BaseProps, "companyCode">) {
  const [data, setData] = useState<{ totalClosingValue: number; count: number; items: any[] } | null>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>(`/api/v1/inventory/monthly-ledger?periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-900">품목별 월별 수불 · 이동평균 원장 (Wave N · {periodKey})</h3>
          <p className="text-[11px] text-slate-500">기초 + 입고 − 출고 = 기말 · 기말 평가금액 합계 <b className="tabular-nums">{fmt(data?.totalClosingValue)}</b></p>
        </div>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">품목</th><th className="px-2 py-1.5">창고</th><th className="px-2 py-1.5 text-right">기초</th><th className="px-2 py-1.5 text-right">입고</th><th className="px-2 py-1.5 text-right">출고</th><th className="px-2 py-1.5 text-right">기말</th><th className="px-2 py-1.5 text-right">평가금액</th></tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((r, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-medium">{r.itemCode}</td>
                <td className="px-2 py-1.5">{r.warehouseCode}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.openingQty}</td>
                <td className="px-2 py-1.5 text-right tabular-nums text-emerald-700">{r.inQty}</td>
                <td className="px-2 py-1.5 text-right tabular-nums text-rose-700">{r.outQty}</td>
                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{r.closingQty}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.closingValue)}</td>
              </tr>
            ))}
            {(!data || data.items.length === 0) && <tr><td colSpan={7} className="px-3 py-3 text-center text-[11px] text-slate-400">수불 데이터가 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
