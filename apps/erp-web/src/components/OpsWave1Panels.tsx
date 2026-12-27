// Ops Wave 1 UI Panels: Individual Outbox DLQ Console & Monthly KPI Snapshots (MoM)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function OutboxDlqConsolePanel({ token }: { token: string | null }) {
  const [rows, setRows] = useState<any[]>([]);
  const [byType, setByType] = useState<{ type: string; count: number }[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [res, sum] = await Promise.all([
        erpFetch<any[]>("/api/v1/system/outbox-dlq", {}, token),
        erpFetch<{ byType?: { type: string; count: number }[] }>(
          "/api/v1/system/outbox-dlq/summary",
          {},
          token,
        ).catch(() => ({ byType: [] })),
      ]);
      setRows(Array.isArray(res) ? res : []);
      setByType(Array.isArray(sum?.byType) ? sum.byType : []);
      setSelected([]);
    } catch {
      // silent
    }
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!detail) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetail(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail]);

  function toggleId(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function retryOne(id: string) {
    if (!token) return;
    if (!window.confirm(`DLQ 이벤트(${id.slice(0, 8)})를 재발행하시겠습니까?`)) return;
    try {
      await erpFetch(`/api/v1/system/outbox-dlq/${id}/retry`, { method: "POST" }, token);
      setMsg("단건 재발행 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function discardOne(id: string) {
    if (!token) return;
    if (!window.confirm(`DLQ 이벤트(${id.slice(0, 8)})를 영구 폐기하시겠습니까?`)) return;
    try {
      await erpFetch(`/api/v1/system/outbox-dlq/${id}`, { method: "DELETE" }, token);
      setMsg("단건 폐기 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function bulkRetry() {
    if (!token || selected.length === 0) return;
    if (!window.confirm(`선택한 DLQ 이벤트 ${selected.length}건을 일괄 재발행하시겠습니까?`)) return;
    try {
      const res = await erpFetch<{ requeued?: number }>(
        "/api/v1/system/outbox-dlq/bulk-retry",
        { method: "POST", body: JSON.stringify({ ids: selected }) },
        token,
      );
      setMsg(`선택 재발행 완료 (${res?.requeued ?? 0}건)`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function openDetail(id: string) {
    if (!token) return;
    try {
      const res = await erpFetch<any>(`/api/v1/system/outbox-dlq/${id}`, {}, token);
      setDetail(res);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function bulkDiscard() {
    if (!token || selected.length === 0) return;
    if (!window.confirm(`선택한 DLQ 이벤트 ${selected.length}건을 영구 폐기하시겠습니까?`)) return;
    try {
      const res = await erpFetch<{ discarded?: number }>(
        "/api/v1/system/outbox-dlq/bulk-discard",
        { method: "POST", body: JSON.stringify({ ids: selected }) },
        token,
      );
      setMsg(`선택 폐기 완료 (${res?.discarded ?? 0}건)`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const visibleRows = typeFilter ? rows.filter((r) => r.type === typeFilter) : rows;
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selected.includes(r.id));

  function toggleAllVisible() {
    if (allVisibleSelected) {
      const visibleIds = new Set(visibleRows.map((r) => r.id));
      setSelected((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selected, ...visibleRows.map((r) => r.id)]);
      setSelected(Array.from(merged));
    }
  }

  return (
    <div id="ops-dlq" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          Outbox DLQ 개별 이벤트 운영 콘솔 (Ops Wave 1·6·11·20·24)
          <span
            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              visibleRows.length > 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {typeFilter ? `${visibleRows.length} / ${rows.length}건` : `${rows.length}건`}
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          {typeFilter && (
            <button
              type="button"
              onClick={() => setTypeFilter("")}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              필터 초기화
            </button>
          )}
          {visibleRows.length > 0 && (
            <label className="mr-1 flex cursor-pointer items-center gap-1 text-[11px] text-slate-600">
              <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} />
              전체 선택
            </label>
          )}
          {selected.length > 0 && (
            <>
              <button type="button" title="선택한 DLQ 이벤트를 일괄 재발행합니다" onClick={() => void bulkRetry()} className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white">선택 재발행 ({selected.length})</button>
              <button type="button" title="선택한 DLQ 이벤트를 영구 폐기합니다" onClick={() => void bulkDiscard()} className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white">선택 폐기 ({selected.length})</button>
              <button type="button" onClick={() => setSelected([])} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">선택 해제</button>
            </>
          )}
          <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
        </div>
      </div>
      {byType.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {byType.map((b) => {
            const active = typeFilter === b.type;
            return (
              <button
                key={b.type}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter((cur) => (cur === b.type ? "" : b.type))}
                className={`rounded border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                {b.type}: {b.count}건{active ? " ✕" : ""}
              </button>
            );
          })}
        </div>
      )}
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="space-y-1.5 text-xs">
        {visibleRows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 px-3 py-1.5">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggleId(r.id)} />
              <span><b className="font-mono text-[11px]">{String(r.id).slice(0, 8)}</b> · {r.type} (시도 {r.attempts}회)</span>
            </label>
            <div className="flex gap-1.5">
              <button type="button" title="선택한 이벤트의 Payload JSON 보기" onClick={() => void openDetail(r.id)} className="rounded bg-slate-700 px-2 py-0.5 text-[10px] text-white">상세</button>
              <button type="button" onClick={() => void retryOne(r.id)} className="rounded bg-amber-600 px-2 py-0.5 text-[10px] text-white">재발행</button>
              <button type="button" onClick={() => void discardOne(r.id)} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] text-white">폐기</button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="text-[11px] text-slate-400">보류 중인 DLQ 이벤트가 없습니다.</div>}
      </div>
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                DLQ 이벤트 상세 · {detail.type}
              </h4>
              <button type="button" onClick={() => setDetail(null)} className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200">
                닫기
              </button>
            </div>
            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>ID: <span className="font-mono">{detail.id}</span> · Source: {detail.source} · 시도 {detail.attempts}회</span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(JSON.stringify(detail.payload ?? null, null, 2));
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? "복사됨 ✓" : "Payload 복사"}
              </button>
            </div>
            <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] text-emerald-200">
              {JSON.stringify(detail.payload ?? null, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export function KpiSnapshotPanel({ token, companyCode, periodKey }: { token: string | null; companyCode: string; periodKey: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/finance/kpi-snapshots?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);
  useEffect(() => {
    void load();
  }, [load]);

  async function capture() {
    if (!token) return;
    if (!window.confirm(`${companyCode} 법인의 ${periodKey} KPI 스냅샷을 저장(덮어쓰기)하시겠습니까?`)) return;
    try {
      await erpFetch("/api/v1/finance/kpi-snapshots", { method: "POST", body: JSON.stringify({ companyCode, periodKey }) }, token);
      setMsg(`${periodKey} KPI 스냅샷 저장 완료`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div id="fin-kpi-snap" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          월별 재무/원가 KPI 스냅샷 · 전월 대비 증감 (Ops Wave 1·14·20·26)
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
                `kpi-snapshots-${companyCode}.csv`,
                ["기간", "미결AR", "AR증감", "미결AP", "재고수량", "DLQ"],
                rows.map((r) => [
                  r.periodKey,
                  r.openArAmount,
                  r.arMomDelta,
                  r.openApAmount,
                  r.inventoryQty,
                  r.outboxDlqCount,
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
          <button type="button" disabled={!token} onClick={() => void capture()} className="rounded bg-tabactive px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50">
            {periodKey} 스냅샷 저장
          </button>
        </div>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">기간</th><th className="px-2 py-1.5 text-right">미결 AR</th><th className="px-2 py-1.5 text-right">AR 증감</th><th className="px-2 py-1.5 text-right">미결 AP</th><th className="px-2 py-1.5 text-right">재고수량</th><th className="px-2 py-1.5 text-right">DLQ</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.periodKey}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.openArAmount)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums text-blue-700">{fmt(r.arMomDelta)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.openApAmount)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.inventoryQty)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.outboxDlqCount}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-3 text-center text-[11px] text-slate-400">저장된 월별 KPI 스냅샷이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
