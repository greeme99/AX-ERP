// Ops Wave 2 UI Panels: Daily Integrity Checks, Cost Anomaly Detection & Multi-Company Health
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
};

export function IntegrityCheckPanel({
  token,
  companyCode,
  plantCode,
}: {
  token: string | null;
  companyCode: string;
  plantCode: string;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [running, setRunning] = useState(false);
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [note, setNote] = useState("");
  const [copiedFindings, setCopiedFindings] = useState(false);
  const [onlyUnresolved, setOnlyUnresolved] = useState(false);
  const [escCount, setEscCount] = useState(0);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [res, esc] = await Promise.all([
        erpFetch<any[]>(
          `/api/v1/system/integrity-checks?companyCode=${encodeURIComponent(companyCode)}&limit=10&onlyUnresolved=${onlyUnresolved}`,
          {},
          token,
        ),
        erpFetch<{ escalationCount?: number }>(
          `/api/v1/system/integrity-checks/escalations?companyCode=${encodeURIComponent(companyCode)}&olderThanHours=24`,
          {},
          token,
        ).catch(() => ({ escalationCount: 0 })),
      ]);
      setRows(Array.isArray(res) ? res : []);
      setEscCount(Number(esc?.escalationCount ?? 0));
    } catch {
      // silent
    }
  }, [token, companyCode, onlyUnresolved]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedRow) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRow(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedRow]);

  async function runCheck() {
    if (!token) return;
    setRunning(true);
    setMsg("");
    try {
      const res = await erpFetch<any>(
        "/api/v1/system/integrity-checks",
        { method: "POST", body: JSON.stringify({ companyCode, plantCode }) },
        token,
      );
      setMsg(`점검 완료: ${res?.overallStatus ?? "OK"}`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  async function resolveSelected() {
    if (!token || !selectedRow?.id) return;
    if (!window.confirm("선택한 정합성 점검 이슈를 조치 완료 처리하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/system/integrity-checks/${selectedRow.id}/resolve`,
        { method: "POST", body: JSON.stringify({ resolutionNote: note.trim() || "조치 완료" }) },
        token,
      );
      setMsg("정합성 점검 이슈 조치 완료 처리됨");
      setNote("");
      setSelectedRow(null);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div id="ops-integrity" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          일일 데이터 정합성 점검 이력 (Ops Wave 2·10·25)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {rows.length}건
          </span>
          {escCount > 0 && (
            <span className="ml-2 rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
              24h+ 미조치 {escCount}건
            </span>
          )}
        </h3>
        <div className="flex items-center gap-1.5">
          <label className="mr-1 flex cursor-pointer items-center gap-1 text-[11px] text-slate-600">
            <input type="checkbox" checked={onlyUnresolved} onChange={(e) => setOnlyUnresolved(e.target.checked)} />
            미조치만
          </label>
          <button
            type="button"
            disabled={!token || running}
            onClick={() => void runCheck()}
            className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            {running ? "점검 중..." : "정합성 점검 실행"}
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              downloadCsv(
                `integrity-checks-${companyCode}${onlyUnresolved ? "-unresolved" : ""}.csv`,
                ["시각", "상태", "음수재고", "불균형전표", "만료예약", "Outbox대기", "DLQ"],
                rows.map((r) => [
                  r.checkedAt,
                  r.overallStatus,
                  r.negativeInventoryCount,
                  r.unbalancedJournalCount,
                  r.staleReservationCount,
                  r.outboxPendingCount,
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
        </div>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">시각</th>
              <th className="py-1.5 pr-2">상태</th>
              <th className="py-1.5 pr-2 text-right">음수재고</th>
              <th className="py-1.5 pr-2 text-right">불균형전표</th>
              <th className="py-1.5 pr-2 text-right">만료예약</th>
              <th className="py-1.5 pr-2 text-right">Outbox대기</th>
              <th className="py-1.5 text-right">DLQ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                title="클릭하여 정합성 점검 이슈 조치 영역 열기"
                onClick={() => {
                  setSelectedRow(r);
                  setNote(r.resolutionNote ?? "");
                }}
                className={`cursor-pointer border-b border-slate-100 hover:bg-slate-50 ${
                  selectedRow?.id === r.id ? "bg-blue-50/60" : ""
                }`}
              >
                <td className="py-1.5 pr-2 text-[11px] text-slate-600">
                  {String(r.checkedAt ?? "").slice(0, 19).replace("T", " ")}
                </td>
                <td className="py-1.5 pr-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[r.overallStatus] ?? STATUS_BADGE.NONE
                    }`}
                  >
                    {r.overallStatus}
                  </span>
                  {r.resolvedAt && (
                    <span className="ml-1 rounded bg-emerald-100 px-1 py-0.5 text-[9px] font-bold text-emerald-700">
                      조치완료
                    </span>
                  )}
                </td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.negativeInventoryCount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.unbalancedJournalCount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.staleReservationCount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.outboxPendingCount)}</td>
                <td className="py-1.5 text-right">{fmt(r.outboxDlqCount)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-3 text-center text-[11px] text-slate-400">
                  실행된 정합성 점검 이력이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {selectedRow && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-bold text-slate-800">
              상세 Findings ({String(selectedRow.checkedAt ?? "").slice(0, 19).replace("T", " ")})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(JSON.stringify(selectedRow.findings ?? [], null, 2));
                  setCopiedFindings(true);
                  window.setTimeout(() => setCopiedFindings(false), 1500);
                }}
                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copiedFindings ? "복사됨 ✓" : "Findings 복사"}
              </button>
              <button type="button" onClick={() => setSelectedRow(null)} className="text-[11px] text-slate-500 hover:text-slate-800">닫기</button>
            </div>
          </div>
          {Array.isArray(selectedRow.findings) && selectedRow.findings.length > 0 ? (
            <ul className="mb-2 space-y-1">
              {selectedRow.findings.map((f: any, idx: number) => (
                <li key={idx} className="rounded bg-white px-2 py-1 text-[11px]">
                  <b>[{f.severity}]</b> {f.message}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mb-2 text-[11px] text-slate-500">검출된 세부 이슈가 없습니다.</div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="조치 메모 입력..."
              className="min-w-[180px] flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
            />
            <button
              type="button"
              onClick={() => void resolveSelected()}
              className="rounded bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white"
            >
              조치 완료
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CompanyHealthPanel({ token }: { token: string | null }) {
  const [rows, setRows] = useState<any[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>("/api/v1/system/company-health", {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalOutboxPending = rows.reduce((sum, r) => sum + Number(r.outboxPendingCount ?? 0), 0);
  const totalOutboxDlq = rows.reduce((sum, r) => sum + Number(r.outboxDlqCount ?? 0), 0);

  return (
    <div id="ops-health" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          법인별 운영 헬스 비교 (Ops Wave 2·23·24)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {rows.length}개 법인
          </span>
          <span
            className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              totalOutboxPending > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            Outbox 대기 {fmt(totalOutboxPending)}
          </span>
          <span
            className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
              totalOutboxDlq > 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            DLQ {fmt(totalOutboxDlq)}
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              downloadCsv(
                "company-health.csv",
                ["법인", "미결AR", "미결AP", "음수재고", "Outbox대기", "DLQ", "최근점검"],
                rows.map((r) => [
                  r.companyCode,
                  r.openArAmount,
                  r.openApAmount,
                  r.negativeInventoryCount,
                  r.outboxPendingCount,
                  r.outboxDlqCount,
                  r.lastCheckStatus,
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
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">법인</th>
              <th className="py-1.5 pr-2 text-right">미결 AR</th>
              <th className="py-1.5 pr-2 text-right">미결 AP</th>
              <th className="py-1.5 pr-2 text-right">음수재고(전사)</th>
              <th className="py-1.5 pr-2 text-right">Outbox 대기</th>
              <th className="py-1.5 pr-2 text-right">DLQ</th>
              <th className="py-1.5">최근 점검</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.companyCode} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-bold text-slate-800">{r.companyCode}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.openArAmount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.openApAmount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.negativeInventoryCount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.outboxPendingCount)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.outboxDlqCount)}</td>
                <td className="py-1.5">
                  <span
                    title={
                      r.lastCheckedAt
                        ? `최근 점검: ${String(r.lastCheckedAt).slice(0, 19).replace("T", " ")}`
                        : "아직 실행된 점검 이력이 없습니다"
                    }
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE[r.lastCheckStatus] ?? STATUS_BADGE.NONE
                    }`}
                  >
                    {r.lastCheckStatus}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-3 text-center text-[11px] text-slate-400">
                  조회할 법인 운영 데이터가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CostAnomalyPanel({
  token,
  companyCode,
}: {
  token: string | null;
  companyCode: string;
}) {
  const [thresholdPct, setThresholdPct] = useState("10");
  const [onlyUnacked, setOnlyUnacked] = useState(false);
  const [periodKey, setPeriodKey] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const th = Number(thresholdPct) || 10;
      const pkPart = periodKey ? `&periodKey=${encodeURIComponent(periodKey)}` : "";
      const res = await erpFetch<{ items?: any[] }>(
        `/api/v1/finance/cost-anomalies?companyCode=${encodeURIComponent(companyCode)}&thresholdPct=${th}&onlyUnacked=${onlyUnacked}${pkPart}`,
        {},
        token,
      );
      setRows(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode, thresholdPct, onlyUnacked, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function ackOne(id: string) {
    if (!token) return;
    if (!window.confirm("이 원가 이상 징후를 확인(ACK) 처리하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/finance/cost-anomalies/${id}/ack`,
        { method: "POST", body: JSON.stringify({ companyCode, ackNote: "운영자 확인" }) },
        token,
      );
      setMsg("이상 징후 확인(ACK) 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function unackOne(id: string) {
    if (!token) return;
    if (!window.confirm("이 원가 이상 징후의 확인(ACK) 상태를 해제하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(`/api/v1/finance/cost-anomalies/${id}/ack`, { method: "DELETE" }, token);
      setMsg("이상 징후 ACK 해제 완료");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div id="fin-cost-anomaly" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          원가 · 수익성 이상 징후 탐지 (Ops Wave 2·6·19·22)
          <span
            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              rows.length > 0 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {rows.length}건
          </span>
        </h3>
        <div className="flex items-center gap-2 text-xs">
          <label className="flex cursor-pointer items-center gap-1 text-[11px] text-slate-600">
            <input type="checkbox" checked={onlyUnacked} onChange={(e) => setOnlyUnacked(e.target.checked)} />
            미확인만
          </label>
          <input
            type="month"
            value={periodKey}
            onChange={(e) => setPeriodKey(e.target.value)}
            aria-label="원가 이상 징후 기간 필터"
            className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px]"
          />
          <label className="flex items-center gap-1 text-[11px] text-slate-600">
            임계치(%)
            <input
              type="number"
              min={0}
              max={500}
              value={thresholdPct}
              onChange={(e) => setThresholdPct(e.target.value)}
              className="w-16 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs"
            />
          </label>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() =>
              downloadCsv(
                `cost-anomalies-${companyCode}-${periodKey || "ALL"}.csv`,
                ["기간", "품목ID", "유형", "표준단가", "실제단가", "총차이", "차이율(%)", "확인시각"],
                rows.map((r) => [
                  r.periodKey,
                  r.itemId,
                  r.anomalyType,
                  r.stdPrice,
                  r.actualPrice,
                  r.totalVariance,
                  r.variancePct,
                  r.ackedAt ?? "",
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
            조회
          </button>
          <button
            type="button"
            onClick={() => {
              setThresholdPct("10");
              setOnlyUnacked(false);
              setPeriodKey("");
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
              <th className="py-1.5 pr-2">기간</th>
              <th className="py-1.5 pr-2">품목 ID</th>
              <th className="py-1.5 pr-2">유형</th>
              <th className="py-1.5 pr-2 text-right">표준단가</th>
              <th className="py-1.5 pr-2 text-right">실제단가</th>
              <th className="py-1.5 pr-2 text-right">총차이</th>
              <th className="py-1.5 pr-2 text-right">차이율(%)</th>
              <th className="py-1.5 text-right">확인</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2">{r.periodKey}</td>
                <td className="py-1.5 pr-2 font-mono text-[11px]">{String(r.itemId).slice(0, 8)}</td>
                <td className="py-1.5 pr-2">
                  <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                    {r.anomalyType}
                  </span>
                </td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.stdPrice)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.actualPrice)}</td>
                <td className="py-1.5 pr-2 text-right">{fmt(r.totalVariance)}</td>
                <td className="py-1.5 pr-2 text-right font-semibold text-rose-600">{r.variancePct}%</td>
                <td className="py-1.5 text-right">
                  {r.ackedAt ? (
                    <button
                      type="button"
                      title={`확인: ${r.ackedBy ?? "-"} · ${String(r.ackedAt).slice(0, 19).replace("T", " ")}${r.ackNote ? ` · ${r.ackNote}` : ""}`}
                      onClick={() => void unackOne(r.id)}
                      className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      ACK 해제
                    </button>
                  ) : (
                    <button type="button" onClick={() => void ackOne(r.id)} className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-white">ACK</button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-3 text-center text-[11px] text-slate-400">
                  임계치({thresholdPct}%)를 초과하는 원가 이상 징후가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
