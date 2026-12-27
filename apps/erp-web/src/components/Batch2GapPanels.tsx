// Batch 2 Gap Closure UI Panels:
// - UdiCompliancePanel (UD01 / QM-003: GS1 AI Parser, Expiry D-day Alerts, Regulator Summary)
// - SopAccuracyPanel (MD61 / PP-004: Forecast Entry & MAPE / Attainment %)
// - SubcontractLifecyclePanel (ME2O / PP-008: Summary KPIs & Status Transitions)
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

export function UdiCompliancePanel({
  token,
  companyCode,
}: {
  token: string | null;
  companyCode: string;
}) {
  const [data, setData] = useState<any>(null);
  const [gs1Input, setGs1Input] = useState("(01)08809999000014(17)281224(10)LOT-AX-2612-002(21)SN-A1-2612-0001");
  const [parsed, setParsed] = useState<any>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/quality/udi-compliance?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setData(res);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function parseGs1(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !gs1Input.trim()) return;
    setMsg("");
    try {
      const res = await erpFetch<any>(
        "/api/v1/quality/udi-parse",
        { method: "POST", body: JSON.stringify({ gs1String: gs1Input.trim() }) },
        token,
      );
      setParsed(res);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  const items: any[] = Array.isArray(data?.items) ? data.items : [];
  const sum = data?.summary ?? {};

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          GS1 UDI 바코드 파싱 · 유효기간 경보 · 규제기관 현황 (UD01 · Batch 2)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            총 {sum.total ?? 0}건
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() =>
              downloadCsv(
                `udi-compliance-${companyCode}.csv`,
                ["규제기관", "품목코드", "UDI-DI", "LOT", "시리얼", "남은일수", "유효상태"],
                items.map((r) => [r.authority, r.itemCode, r.udiDi, r.lotNo ?? "", r.serialNo ?? "", r.daysLeft ?? "", r.expiryStatus]),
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

      <div className="grid grid-cols-2 gap-2.5 text-xs md:grid-cols-4">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">정상(VALID)</div>
          <div className="text-lg font-bold text-emerald-700">{sum.valid ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">만료 임박(≤90일)</div>
          <div className="text-lg font-bold text-amber-700">{sum.expiringSoon ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-rose-200 bg-rose-50/40 p-2.5">
          <div className="text-[11px] text-slate-500">만료(EXPIRED)</div>
          <div className="text-lg font-bold text-rose-700">{sum.expired ?? 0}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 text-[11px]">
          <div className="text-slate-500 mb-0.5">규제기관별</div>
          <div className="font-mono font-semibold text-slate-800">
            MFDS {sum.byAuthority?.MFDS ?? 0} · FDA {sum.byAuthority?.FDA ?? 0} · EU {sum.byAuthority?.EU_MDR ?? 0}
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void parseGs1(e)} className="flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/40 p-2.5 text-[11px]">
        <input
          value={gs1Input}
          onChange={(e) => setGs1Input(e.target.value)}
          placeholder="GS1 바코드 문자열 입력 (예: (01)...(17)...(10)...(21)...)"
          className="min-w-[260px] flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px]"
        />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1 font-semibold text-white disabled:opacity-50">
          GS1 파싱 검증
        </button>
      </form>

      {parsed && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-mono flex flex-wrap gap-4">
          <span>DI: <b>{parsed.udiDi ?? "-"}</b> ({parsed.validDi ? "유효 ✓" : "형식오류"})</span>
          <span>유효기간: <b>{parsed.expiryDate ?? "-"}</b></span>
          <span>LOT: <b>{parsed.lotNo ?? "-"}</b></span>
          <span>시리얼: <b>{parsed.serialNo ?? "-"}</b></span>
        </div>
      )}
      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}
    </div>
  );
}

export function SopAccuracyPanel({
  token,
  companyCode,
  itemsRef,
}: {
  token: string | null;
  companyCode: string;
  itemsRef: any[];
}) {
  const [data, setData] = useState<any>(null);
  const [itemId, setItemId] = useState("");
  const [periodKey, setPeriodKey] = useState("2027-02");
  const [forecastQty, setForecastQty] = useState("200");
  const [actualQty, setActualQty] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(
        `/api/v1/scm/sop-accuracy?companyCode=${encodeURIComponent(companyCode)}`,
        {},
        token,
      );
      setData(res);
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveForecast(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    const it = itemId || itemsRef[0]?.itemId;
    if (!it) return setMsg("품목을 먼저 선택하세요.");
    setMsg("");
    try {
      await erpFetch(
        "/api/v1/scm/sop-forecasts",
        {
          method: "POST",
          body: JSON.stringify({
            companyCode,
            itemId: it,
            periodKey,
            forecastQty: Number(forecastQty || 0),
            actualQty: actualQty.trim() ? Number(actualQty) : null,
          }),
        },
        token,
      );
      setMsg(`${periodKey} 수요예측 등록 완료`);
      setActualQty("");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  const items: any[] = Array.isArray(data?.items) ? data.items : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          S&OP 수요예측 등록 · 계획 대비 실적(MAPE) 분석 (MD61 · Batch 2)
          <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-tabactive">
            MAPE {data?.mapePct ?? 0}%
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() =>
              downloadCsv(
                `sop-accuracy-${companyCode}.csv`,
                ["예측번호", "기간", "품목코드", "계획수량", "실적수량", "차이", "달성률(%)", "APE(%)"],
                items.map((r) => [r.forecastNo, r.periodKey, r.itemCode, r.forecastQty, r.actualQty ?? "", r.varianceQty ?? "", r.attainmentPct ?? "", r.apePct ?? ""]),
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

      <form onSubmit={(e) => void saveForecast(e)} className="grid grid-cols-2 gap-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-[11px] md:grid-cols-5">
        <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">
          <option value="">품목 선택</option>
          {itemsRef.map((it) => (
            <option key={it.itemId} value={it.itemId}>
              {it.itemCode} {it.itemName}
            </option>
          ))}
        </select>
        <input value={periodKey} onChange={(e) => setPeriodKey(e.target.value)} placeholder="기간 (YYYY-MM)" className="rounded border border-slate-300 bg-white px-2 py-1 font-mono" />
        <input type="number" min="0" value={forecastQty} onChange={(e) => setForecastQty(e.target.value)} placeholder="계획수량" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <input type="number" min="0" value={actualQty} onChange={(e) => setActualQty(e.target.value)} placeholder="실적수량 (선택)" className="rounded border border-slate-300 bg-white px-2 py-1 text-right" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1 font-semibold text-white disabled:opacity-50">
          예측 등록
        </button>
      </form>

      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">기간</th>
              <th className="py-1.5 pr-2">품목코드</th>
              <th className="py-1.5 pr-2 text-right">계획수량</th>
              <th className="py-1.5 pr-2 text-right">실적수량</th>
              <th className="py-1.5 pr-2 text-right">달성률</th>
              <th className="py-1.5 text-right">오차율(APE)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono">{r.periodKey}</td>
                <td className="py-1.5 pr-2 font-mono font-semibold">{r.itemCode}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(r.forecastQty)}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{r.actualQty != null ? fmt(r.actualQty) : "-"}</td>
                <td className="py-1.5 pr-2 text-right font-mono font-semibold text-emerald-700">
                  {r.attainmentPct != null ? `${r.attainmentPct}%` : "-"}
                </td>
                <td className="py-1.5 text-right font-mono text-amber-700">
                  {r.apePct != null ? `${r.apePct}%` : "-"}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-center text-[11px] text-slate-400">
                  {token ? "등록된 수요예측 데이터가 없습니다." : "로그인 후 조회 가능합니다."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SubcontractLifecyclePanel({
  token,
  companyCode,
  subcontracts,
  onReload,
}: {
  token: string | null;
  companyCode: string;
  subcontracts: any[];
  onReload: () => void;
}) {
  const [msg, setMsg] = useState("");

  async function setStatus(id: string, status: "RECEIVED" | "SETTLED") {
    if (!token) return;
    if (status === "SETTLED" && !window.confirm("이 외주 오더를 정산 완료(SETTLED) 처리하시겠습니까?")) return;
    setMsg("");
    try {
      await erpFetch(
        `/api/v1/production/subcontracts/${id}/status`,
        { method: "POST", body: JSON.stringify({ status }) },
        token,
      );
      setMsg(`외주 상태 변경 완료: ${status}`);
      onReload();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
  }

  const totalFee = subcontracts.reduce((s, r) => s + Number(r.processingFee ?? 0), 0);
  const freeCnt = subcontracts.filter((r) => r.supplyType === "FREE_ISSUE").length;
  const paidCnt = subcontracts.filter((r) => r.supplyType === "PAID_ISSUE").length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          외주 오더 라이프사이클 · 정산 통제 (ME2O · Batch 2)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {subcontracts.length}건
          </span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={subcontracts.length === 0}
            onClick={() =>
              downloadCsv(
                `subcontracts-${companyCode}.csv`,
                ["외주번호", "유형", "수량", "가공비", "상태"],
                subcontracts.map((r) => [r.subNo, r.supplyType, r.qty, r.processingFee, r.status]),
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
          >
            CSV
          </button>
          <button
            type="button"
            onClick={onReload}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
          >
            새로고침
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">사급(FREE_ISSUE)</div>
          <div className="text-lg font-bold">{freeCnt}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">유상(PAID_ISSUE)</div>
          <div className="text-lg font-bold">{paidCnt}건</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5">
          <div className="text-[11px] text-slate-500">총 외주가공비</div>
          <div className="text-lg font-bold text-tabactive">{fmt(totalFee)}원</div>
        </div>
      </div>

      {msg && <div className="text-[11px] font-semibold text-blue-700">{msg}</div>}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1.5 pr-2">외주번호</th>
              <th className="py-1.5 pr-2">사급/유상</th>
              <th className="py-1.5 pr-2 text-right">수량</th>
              <th className="py-1.5 pr-2 text-right">가공비</th>
              <th className="py-1.5 pr-2">상태</th>
              <th className="py-1.5 text-right">상태 전환</th>
            </tr>
          </thead>
          <tbody>
            {subcontracts.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-1.5 pr-2 font-mono font-semibold">{r.subNo}</td>
                <td className="py-1.5 pr-2">{r.supplyType}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(r.qty)}</td>
                <td className="py-1.5 pr-2 text-right font-mono">{fmt(r.processingFee)}</td>
                <td className="py-1.5 pr-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      r.status === "SETTLED"
                        ? "bg-emerald-50 text-emerald-700"
                        : r.status === "RECEIVED"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="py-1.5 text-right whitespace-nowrap">
                  {r.status === "ISSUED" && (
                    <button type="button" onClick={() => void setStatus(r.id, "RECEIVED")} className="rounded bg-amber-600 px-2 py-0.5 text-[10px] text-white">
                      입고완료
                    </button>
                  )}
                  {r.status === "RECEIVED" && (
                    <button type="button" onClick={() => void setStatus(r.id, "SETTLED")} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white">
                      정산완료
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {subcontracts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-3 text-center text-[11px] text-slate-400">
                  {token ? "등록된 외주 오더가 없습니다." : "로그인 후 조회 가능합니다."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
