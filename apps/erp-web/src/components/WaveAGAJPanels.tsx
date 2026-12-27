// Wave AG~AJ UI Panels: Carry-Forward Verify, Cost Close Verify, Shortcut Hint Badge, Access Logs
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function ShortcutHintBadge() {
  return (
    <button
      type="button"
      title="키보드 단축키 치트시트 (?)"
      onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "?" }))}
      className="rounded-full border border-slate-300 bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-white"
    >
      ? 단축키
    </button>
  );
}

export function CarryForwardPanel({ token, companyCode, periodKey }: { token: string | null; companyCode: string; periodKey: string }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/finance/carry-forward-check?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode, periodKey]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">전표 기간 이월(Carry-Forward) 검증 (Wave AG · {periodKey})</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-5">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">차변 합계</div><div className="font-bold tabular-nums">{fmt(data?.totalDebit)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">대변 합계</div><div className="font-bold tabular-nums">{fmt(data?.totalCredit)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2"><div className="text-[10px] text-blue-700">미결 AR</div><div className="font-bold tabular-nums">{fmt(data?.openArAmount)}</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">미결 AP</div><div className="font-bold tabular-nums">{fmt(data?.openApAmount)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">이월 준비</div><div className="font-bold">{data?.readyToCarryForward ? "READY" : data ? "CHECK" : "-"}</div></div>
      </div>
    </div>
  );
}

export function CostCloseVerifyPanel({ token, companyCode, periodKey }: { token: string | null; companyCode: string; periodKey: string }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/costing/close-verify?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode, periodKey]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">원가 마감 검증 · 0원 대사 리포트 (Wave AH · {periodKey})</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">총 원가</div><div className="font-bold tabular-nums">{fmt(data?.totalCost)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">배부 간접비</div><div className="font-bold tabular-nums">{fmt(data?.totalPoolOverhead)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">총 차이금액</div><div className="font-bold tabular-nums">{fmt(data?.totalVariance)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">대사 상태</div><div className="font-bold">{data?.reconciled ? "RECONCILED (0)" : data ? "DIFF" : "-"}</div></div>
      </div>
    </div>
  );
}

export function AccessLogsPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/system/access-logs?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">중요 마스터 접근 이력 (Wave AJ · Access Log)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="text-[11px] text-slate-500">최근 기록된 마스터 열람 이력: <b className="tabular-nums">{rows.length}건</b></div>
    </div>
  );
}
