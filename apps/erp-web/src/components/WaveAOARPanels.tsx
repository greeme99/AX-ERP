// Wave AO~AR UI Panels: Code Rules Self-Diagnosis, Yield/Scrap Cost Loss, Auto-Refresh Toggle, Outbox Health Monitor
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function AutoRefreshToggle({ onTick }: { onTick: () => void }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(onTick, 30000);
    return () => clearInterval(t);
  }, [on, onTick]);

  return (
    <button
      type="button"
      onClick={() => setOn((v) => !v)}
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        on ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-300 bg-white text-slate-600"
      }`}
    >
      자동새로고침 30s: {on ? "ON" : "OFF"}
    </button>
  );
}

export function CodeRulesCheckPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/system/code-rules-check", {}, token));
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
        <h3 className="text-xs font-bold text-slate-900">채번 규칙(code_rules) 정합성 자가진단 (Wave AO)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">진단 실행</button>
      </div>
      <div className="text-[11px] text-slate-600">
        검증 규칙: <b className="tabular-nums">{data?.validCount ?? 0} / {data?.total ?? 0}</b> · 상태: <b>{data ? (data.allValid ? "ALL VALID" : "CHECK") : "-"}</b>
      </div>
    </div>
  );
}

export function YieldScrapPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/production/yield-scrap", {}, token));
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
        <h3 className="text-xs font-bold text-slate-900">공정별 수율(Yield%) · 스크랩 손실 집계 (Wave AP)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">양품 수량</div><div className="font-bold tabular-nums">{fmt(data?.goodQty)}</div></div>
        <div className="rounded border border-rose-200 bg-rose-50 p-2"><div className="text-[10px] text-rose-700">불량/스크랩</div><div className="font-bold tabular-nums">{fmt(data?.scrapQty)}</div></div>
        <div className="rounded border border-blue-200 bg-blue-50 p-2"><div className="text-[10px] text-blue-700">수율 (Yield)</div><div className="font-bold tabular-nums">{data?.yieldPct ?? 100}%</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">추정 스크랩 손실</div><div className="font-bold tabular-nums">{fmt(data?.estimatedScrapLoss)}</div></div>
      </div>
    </div>
  );
}

export function OutboxHealthPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);
  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/system/outbox-health", {}, token));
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
        <h3 className="text-xs font-bold text-slate-900">외부 연계(MES/QMS/WMS) Outbox · DLQ 모니터 (Wave AR)</h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
        <div className="rounded border border-slate-200 bg-slate-50 p-2"><div className="text-[10px] text-slate-500">대기 (Pending)</div><div className="font-bold tabular-nums">{fmt(data?.pending)}</div></div>
        <div className="rounded border border-emerald-200 bg-emerald-50 p-2"><div className="text-[10px] text-emerald-700">발행 완료</div><div className="font-bold tabular-nums">{fmt(data?.published)}</div></div>
        <div className="rounded border border-rose-200 bg-rose-50 p-2"><div className="text-[10px] text-rose-700">DLQ</div><div className="font-bold tabular-nums">{fmt(data?.dlq)}</div></div>
        <div className="rounded border border-amber-200 bg-amber-50 p-2"><div className="text-[10px] text-amber-700">MES 출하 대기</div><div className="font-bold tabular-nums">{fmt(data?.mesPending)}</div></div>
      </div>
    </div>
  );
}
