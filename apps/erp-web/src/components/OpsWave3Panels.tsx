// Ops Wave 3 UI Panels: Ops Summary Card, Period Reopen Approval & Production Scrap Alert Rules
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

const STATUS_BADGE: Record<string, string> = {
  OK: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WARN: "bg-amber-50 text-amber-700 border-amber-200",
  ERROR: "bg-rose-50 text-rose-700 border-rose-200",
  NONE: "bg-slate-50 text-slate-500 border-slate-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-300",
};

export function OpsSummaryCard({
  token,
  companyCode,
  onNavigate,
}: {
  token: string | null;
  companyCode: string;
  onNavigate?: (tab: "system" | "finance", subKey: string) => void;
}) {
  const [summary, setSummary] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/system/ops-summary?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setSummary(res);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const status = summary?.lastCheckStatus ?? "NONE";

  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-bold text-slate-800">운영 상태 ({companyCode})</span>
        <span className="text-slate-600">
          Outbox 대기{" "}
          <b className={Number(summary?.outboxPending ?? 0) > 0 ? "text-amber-600" : "text-slate-900"}>
            {fmt(summary?.outboxPending)}
          </b>
        </span>
        <button
          type="button"
          onClick={() => onNavigate?.("system", "audit")}
          className="text-slate-600 hover:text-tabactive hover:underline"
        >
          DLQ <b className={Number(summary?.outboxDlq ?? 0) > 0 ? "text-amber-600" : "text-slate-900"}>{fmt(summary?.outboxDlq)}</b>
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("finance", "close")}
          className="text-slate-600 hover:text-tabactive hover:underline"
        >
          재오픈 대기 <b className="text-slate-900">{fmt(summary?.pendingReopen)}</b>
        </button>
        <button
          type="button"
          title={summary?.lastCheckedAt ? `최근 점검: ${String(summary.lastCheckedAt).slice(0, 19).replace("T", " ")}` : "아직 실행된 점검 이력이 없습니다"}
          onClick={() => onNavigate?.("system", "audit")}
          className="flex items-center gap-1 text-slate-600 hover:text-tabactive hover:underline"
        >
          최근 점검
          <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[status] ?? STATUS_BADGE.NONE}`}>
            {status}
          </span>
        </button>
      </div>
      <button
        type="button"
        onClick={() => void load()}
        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
      >
        상태 갱신
      </button>
    </div>
  );
}

export function PeriodReopenPanel({
  token,
  companyCode,
  periodKey,
}: {
  token: string | null;
  companyCode: string;
  periodKey: string;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchText, setSearchText] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(
        `/api/v1/finance/period-reopen-requests?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function requestReopen() {
    if (!token || !reason.trim()) return;
    setMsg("");
    try {
      await erpFetch(
        "/api/v1/finance/period-reopen-requests",
        { method: "POST", body: JSON.stringify({ companyCode, periodKey, reason: reason.trim() }) },
        token,
      );
      setReason("");
      setMsg(`${periodKey} 재오픈 요청 등록 완료`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function decide(id: string, decision: "APPROVED" | "REJECTED") {
    if (!token) return;
    const msgConfirm =
      decision === "APPROVED"
        ? "이 마감 기간 재오픈 요청을 승인하시겠습니까?"
        : "이 마감 기간 재오픈 요청을 반려하시겠습니까?";
    if (!window.confirm(msgConfirm)) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/finance/period-reopen-requests/${id}/decide`,
        { method: "POST", body: JSON.stringify({ decision }) },
        token,
      );
      setMsg(decision === "APPROVED" ? "재오픈 승인 완료" : "재오픈 반려 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function cancelReq(id: string) {
    if (!token) return;
    if (!window.confirm("이 마감 기간 재오픈 요청을 취소하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(`/api/v1/finance/period-reopen-requests/${id}/cancel`, { method: "POST" }, token);
      setMsg("재오픈 요청 취소 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const q = searchText.trim().toLowerCase();
  const filteredRows = rows.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (q && !String(r.reason ?? "").toLowerCase().includes(q) && !String(r.periodKey ?? "").toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div id="fin-reopen" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          마감 기간 재오픈 요청 · 승인 통제 (Ops Wave 3·13·16·18·23·28)
        </h3>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="사유 검색..."
            aria-label="재오픈 사유 검색"
            className="w-28 rounded border border-slate-300 px-1.5 py-0.5 text-[11px]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="재오픈 상태 필터"
            className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
          >
            <option value="ALL">전체 상태</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <button
            type="button"
            disabled={filteredRows.length === 0}
            onClick={() =>
              downloadCsv(
                `period-reopen-${companyCode}-${statusFilter}.csv`,
                ["기간", "사유", "상태", "요청자", "요청시각", "결정자", "결정시각"],
                filteredRows.map((r) => [
                  r.periodKey,
                  r.reason,
                  r.status,
                  r.requestedBy ?? "",
                  r.requestedAt ?? "",
                  r.decidedBy ?? "",
                  r.decidedAt ?? "",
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
          <button
            type="button"
            onClick={() => {
              setStatusFilter("ALL");
              setSearchText("");
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            초기화
          </button>
        </div>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={`${periodKey} 재오픈 사유 입력...`}
          className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
        />
        <button
          type="button"
          disabled={!token || !reason.trim()}
          onClick={() => void requestReopen()}
          className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
        >
          재오픈 요청
        </button>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="space-y-1.5 text-xs">
        {filteredRows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 px-3 py-1.5">
            <span>
              <b>{r.periodKey}</b> · {r.reason}
              <span className={`ml-2 rounded border px-1.5 py-0.5 text-[10px] font-bold ${STATUS_BADGE[r.status] ?? STATUS_BADGE.NONE}`}>
                {r.status}
              </span>
            </span>
            {r.status === "PENDING" && (
              <div className="flex gap-1.5">
                <button type="button" onClick={() => void decide(r.id, "APPROVED")} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white">승인</button>
                <button type="button" onClick={() => void decide(r.id, "REJECTED")} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] text-white">반려</button>
                <button type="button" onClick={() => void cancelReq(r.id)} className="rounded bg-slate-500 px-2 py-0.5 text-[10px] text-white">취소</button>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && <div className="text-[11px] text-slate-400">등록된 재오픈 요청이 없습니다.</div>}
      </div>
    </div>
  );
}

export function ScrapAlertPanel({
  token,
  companyCode,
  plantCode,
}: {
  token: string | null;
  companyCode: string;
  plantCode: string;
}) {
  const [maxPct, setMaxPct] = useState("5");
  const [rows, setRows] = useState<any[]>([]);
  const [onlyWithNote, setOnlyWithNote] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/production/scrap-alerts?companyCode=${encodeURIComponent(companyCode)}&plantCode=${encodeURIComponent(plantCode)}`,
        {},
        token,
      );
      if (res?.maxScrapRatePct != null) setMaxPct(String(res.maxScrapRatePct));
      setRows(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode, plantCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveRule() {
    if (!token) return;
    if (!window.confirm(`${companyCode} · ${plantCode} 스크랩율 임계치를 ${maxPct}%로 저장하시겠습니까?`)) return;
    setMsg("");
    try {
      await erpFetch(
        "/api/v1/production/scrap-alerts/rule",
        { method: "POST", body: JSON.stringify({ companyCode, plantCode, maxScrapRatePct: Number(maxPct) || 5 }) },
        token,
      );
      setMsg(`스크랩율 임계치 ${maxPct}% 저장 완료`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function saveCauseNote(orderId: string, existing?: string) {
    if (!token) return;
    const text = window.prompt("스크랩 원인 메모를 입력하세요", existing ?? "");
    if (!text || !text.trim()) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/production/scrap-alerts/${orderId}/note`,
        { method: "POST", body: JSON.stringify({ companyCode, causeNote: text.trim() }) },
        token,
      );
      setMsg("스크랩 원인 메모 저장 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const visibleRows = onlyWithNote
    ? rows.filter((r) => typeof r.causeNote === "string" && r.causeNote.trim().length > 0)
    : rows;

  return (
    <div id="mfg-scrap-alert" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          공정 스크랩 · 수율 임계치 경보 (Ops Wave 3·18·24·29)
          <span
            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              visibleRows.length > 0 ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {onlyWithNote ? `${visibleRows.length} / ${rows.length}건` : `${rows.length}건`}
          </span>
        </h3>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <label className="mr-1 flex cursor-pointer items-center gap-1 text-[11px] text-slate-600">
            <input
              type="checkbox"
              checked={onlyWithNote}
              onChange={(e) => setOnlyWithNote(e.target.checked)}
            />
            메모 있음만
          </label>
          <label className="flex items-center gap-1 text-[11px] text-slate-600">
            임계치(%)
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              title="0~100% 사이 스크랩율 임계치"
              value={maxPct}
              onChange={(e) => setMaxPct(e.target.value)}
              className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs"
            />
          </label>
          <button
            type="button"
            disabled={!token}
            onClick={() => void saveRule()}
            className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            저장
          </button>
          <button
            type="button"
            disabled={visibleRows.length === 0}
            onClick={() =>
              downloadCsv(
                `scrap-alerts-${companyCode}-${plantCode}-ge${maxPct}.csv`,
                ["작업지시번호", "상태", "양품수량", "스크랩수량", "스크랩율(%)", "원인메모"],
                visibleRows.map((r) => [
                  r.orderNo,
                  r.status,
                  r.completedQty,
                  r.scrapQty,
                  r.scrapRatePct,
                  r.causeNote ?? "",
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
          <button
            type="button"
            onClick={() => {
              setOnlyWithNote(false);
              void load();
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            초기화
          </button>
        </div>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">작업지시번호</th>
              <th className="py-1.5 pr-2">상태</th>
              <th className="py-1.5 pr-2 text-right">양품</th>
              <th className="py-1.5 pr-2 text-right">스크랩</th>
              <th className="py-1.5 pr-2 text-right">스크랩율(%)</th>
              <th className="py-1.5">원인 메모</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono text-[11px]">{r.orderNo}</td>
                <td className="py-1.5 pr-2">{r.status}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.completedQty)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.scrapQty)}</td>
                <td className="py-1.5 pr-2 text-right font-semibold text-rose-600">{r.scrapRatePct}%</td>
                <td className="py-1.5">
                  <button
                    type="button"
                    title="클릭하여 스크랩 원인 메모 등록/수정"
                    onClick={() => void saveCauseNote(r.id, r.causeNote)}
                    className={`rounded border px-2 py-0.5 text-[10px] hover:opacity-90 ${
                      r.causeNote
                        ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-700"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {r.causeNote ? `메모 있음 · ${r.causeNote}` : "메모 등록"}
                  </button>
                </td>
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-center text-[11px] text-slate-400">
                  {onlyWithNote
                    ? "원인 메모가 등록된 스크랩 경보 항목이 없습니다."
                    : `임계치(${maxPct}%)를 초과한 작업지시가 없습니다.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
