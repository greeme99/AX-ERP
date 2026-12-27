// Wave AS~AV UI Panels: Outbox DLQ Retry, Inventory Turnover & DOS, Consolidated Audit Summary
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function OutboxDlqRetryPanel({ token }: { token: string | null }) {
  const [msg, setMsg] = useState("");
  async function retry() {
    if (!token) return;
    try {
      const res = await erpFetch<any>("/api/v1/system/outbox-dlq-retry", { method: "POST" }, token);
      setMsg(`DLQ 재발행 완료: ${res.requeued ?? 0}건 복귀`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs text-slate-700">
        <b>Outbox DLQ 재발행 복구 (Wave AS)</b> — 보류된 DLQ 이벤트를 대기열로 복귀시켜 워커 재전송 유도
        {msg && <span className="ml-2 font-semibold text-blue-700">{msg}</span>}
      </div>
      <button type="button" disabled={!token} onClick={() => void retry()} className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
        DLQ 일괄 재발행
      </button>
    </div>
  );
}

export function TurnoverDosPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/inventory/turnover-dos", {}, token));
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
        <h3 className="text-xs font-bold text-slate-900">재고 회전율(Turnover) · 안전재고 일수(DOS) (Wave AT)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">현재고 수량</div><div className="font-bold tabular-nums">{fmt(data?.onHandQty)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">최근 30일 출고</div><div className="font-bold tabular-nums">{fmt(data?.issued30d)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2"><div className="text-[10px] text-blue-700">연환산 회전율</div><div className="font-bold tabular-nums">{data?.annualizedTurnoverRatio ?? 0}회</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">재고일수 (DOS)</div><div className="font-bold tabular-nums">{data?.daysOfSupply ?? 0}일</div></div>
      </div>
    </div>
  );
}

export function ConsolidatedAuditPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/system/consolidated-audit", {}, token));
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
        <h3 className="text-xs font-bold text-slate-900">다법인 연결 감사 요약 리포트 (Wave AV)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-6">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">감사로그</div><div className="font-bold tabular-nums">{fmt(data?.auditLogs)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">기간마감</div><div className="font-bold tabular-nums">{fmt(data?.periodCloses)}</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">대기 변경요청</div><div className="font-bold tabular-nums">{fmt(data?.pendingChangeRequests)}</div></div>
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">접근로그</div><div className="font-bold tabular-nums">{fmt(data?.masterAccessLogs)}</div></div>
        <div className="rounded border border-rose-200 bg-rose-50 p-2"><div className="text-[10px] text-rose-700">Outbox DLQ</div><div className="font-bold tabular-nums">{fmt(data?.outboxDlqCount)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">거버넌스 상태</div><div className="font-bold">{data?.status ?? "-"}</div></div>
      </div>
    </div>
  );
}
