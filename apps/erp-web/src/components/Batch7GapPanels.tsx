// Batch 7 Gap Closure UI Panels:
// - GlControlSummaryPanel (FI-001: Double-entry balance check, reversal count, period close control)
// - FifoControlPanel (LE-001: FIFO lot depletion, immutable inventory_tx count, next-out queue preview)
// - SmartGridShortcutBar (UX: Korean grid quick shortcuts & A4 print trigger)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function GlControlSummaryPanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/finance/gl-control-summary?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const balanced = data ? Boolean(data.isBalanced) : true;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          복식부기 대차평형 · 마감 통제 요약 (FI-001 · Batch 7)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${balanced ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
            {balanced ? "대차일치" : `차액 ${fmt(data?.balanceDiff)}`}
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">전표 (확정 / 역분개)</div>
          <div className="text-base font-bold tabular-nums">{data?.entryCount ?? 0} ({data?.postedCount ?? 0} / {data?.reversalCount ?? 0})</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">차변 합계</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalDebit)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">대변 합계</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalCredit)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">마감 기간 (재오픈 대기)</div>
          <div className="text-base font-bold tabular-nums text-tabactive">
            {data?.closedPeriodCount ?? 0}건 ({data?.pendingReopenCount ?? 0})
          </div>
          {data?.latestClosedPeriod && <div className="text-[10px] text-slate-500">최근 마감: {data.latestClosedPeriod}</div>}
        </div>
      </div>
    </div>
  );
}

export function FifoControlPanel({ token }: { token: string | null }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>("/api/v1/logistics/fifo-summary", {}, token));
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const queue: any[] = Array.isArray(data?.fifoQueue) ? data.fifoQueue : [];
  const resList: any[] = Array.isArray(data?.reservationsByStatus) ? data.reservationsByStatus : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          FIFO Lot 소진율 · 우선출하 대기열 (LE-001 · Batch 7)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            불변 원장 tx {data?.inventoryTxCount ?? 0}건
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">새로고침</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">활성 LOT</div>
          <div className="text-base font-bold tabular-nums">{data?.lotCount ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">초기 수량 합계</div>
          <div className="text-base font-bold tabular-nums">{fmt(data?.totalInitialQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">잔여 수량 합계</div>
          <div className="text-base font-bold tabular-nums text-tabactive">{fmt(data?.totalRemainingQty)}</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">누적 소진율</div>
          <div className="text-base font-bold tabular-nums">{data?.depletionPct ?? 0}%</div>
        </div>
      </div>
      {resList.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="font-bold text-slate-500">예약 상태:</span>
          {resList.map((r) => (
            <span key={r.status} className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono">
              {r.status} {r.count}건
            </span>
          ))}
        </div>
      )}
      {queue.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-1.5 pr-3">순위</th>
                <th className="py-1.5 pr-3">LOT 번호</th>
                <th className="py-1.5 pr-3">창고</th>
                <th className="py-1.5 pr-3">입고일</th>
                <th className="py-1.5 pr-3 text-right">초기</th>
                <th className="py-1.5 text-right">잔여</th>
              </tr>
            </thead>
            <tbody>
              {queue.map((l, idx) => (
                <tr key={l.lotNo} className="border-b border-slate-100 last:border-0">
                  <td className="py-1.5 pr-3 font-mono font-bold text-tabactive">#{idx + 1}</td>
                  <td className="py-1.5 pr-3 font-mono font-semibold text-slate-800">{l.lotNo}</td>
                  <td className="py-1.5 pr-3 font-mono text-slate-600">{l.warehouseCode}</td>
                  <td className="py-1.5 pr-3 font-mono text-slate-500">{l.receivedDate}</td>
                  <td className="py-1.5 pr-3 text-right font-mono">{fmt(l.initialQty)}</td>
                  <td className="py-1.5 text-right font-mono font-bold">{fmt(l.remainingQty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SmartGridShortcutBar({ onExportCsv }: { onExportCsv?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[11px] shadow-sm print:hidden">
      <div className="flex flex-wrap items-center gap-2 text-slate-600">
        <span className="font-bold text-slate-800">SmartGrid 빠른 작업 (Batch 7)</span>
        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono">Ctrl+K</span>
        <span>T-Code 이동</span>
        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono">Esc</span>
        <span>모달 닫기</span>
      </div>
      <div className="flex items-center gap-1.5">
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
          >
            CSV 내보내기
          </button>
        )}
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-tabactive hover:bg-blue-100"
        >
          A4 인쇄 미리보기
        </button>
      </div>
    </div>
  );
}
