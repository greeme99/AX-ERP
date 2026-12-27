// Ops Wave 5 UI Panels: Multi-Filter Audit Log Search & Missing/Zero Standard Cost Report
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";
import { downloadCsv } from "../lib/csv";

export function AuditLogSearchPanel({
  token,
  companyCode,
}: {
  token: string | null;
  companyCode: string;
}) {
  const [tableName, setTableName] = useState("");
  const [action, setAction] = useState("");
  const [actorSub, setActorSub] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [detail, setDetail] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<"" | "before" | "after">("");

  function copyJson(key: "before" | "after", val: unknown) {
    void navigator.clipboard?.writeText(JSON.stringify(val ?? null, null, 2));
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 1500);
  }

  async function openDetail(id: string) {
    if (!token) return;
    try {
      const res = await erpFetch<any>(`/api/v1/system/audit-logs/${id}`, {}, token);
      setDetail(res);
    } catch {
      // silent
    }
  }

  const search = useCallback(async () => {
    if (!token) return;
    try {
      const qs = new URLSearchParams({ companyCode, limit: "50" });
      if (tableName.trim()) qs.set("tableName", tableName.trim());
      if (action.trim()) qs.set("action", action.trim());
      if (actorSub.trim()) qs.set("actorSub", actorSub.trim());
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await erpFetch<any[]>(`/api/v1/system/audit-logs/search?${qs}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      // silent
    }
  }, [token, companyCode, tableName, action, actorSub, from, to]);

  useEffect(() => {
    void search();
  }, [search]);

  useEffect(() => {
    if (!detail) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetail(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detail]);

  return (
    <div id="ops-audit-search" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          감사로그 다중 필터 검색 (Ops Wave 5·19·26)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {rows.length}건
          </span>
        </h3>
        <button
          type="button"
          disabled={rows.length === 0}
          onClick={() =>
            downloadCsv(
              `audit-search-${companyCode}${from || to ? `-${from || "start"}-to-${to || "now"}` : ""}.csv`,
              ["시각", "테이블", "액션", "대상키", "실행자"],
              rows.map((r) => [r.createdAt, r.tableName, r.action, r.pkValue, r.actorSub ?? ""]),
            )
          }
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50"
        >
          CSV
        </button>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
        <input
          type="text"
          value={tableName}
          onChange={(e) => setTableName(e.target.value)}
          placeholder="테이블명..."
          className="w-32 rounded border border-slate-300 px-2 py-1 text-xs"
        />
        <input
          type="text"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder="액션명..."
          className="w-32 rounded border border-slate-300 px-2 py-1 text-xs"
        />
        <input
          type="text"
          value={actorSub}
          onChange={(e) => setActorSub(e.target.value)}
          placeholder="실행자..."
          className="w-28 rounded border border-slate-300 px-2 py-1 text-xs"
        />
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded border border-slate-300 px-2 py-1 text-xs"
        />
        <span className="text-slate-400">~</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded border border-slate-300 px-2 py-1 text-xs"
        />
        <button
          type="button"
          onClick={() => void search()}
          className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white"
        >
          검색
        </button>
        <button
          type="button"
          onClick={() => {
            setTableName("");
            setAction("");
            setActorSub("");
            setFrom("");
            setTo("");
          }}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          초기화
        </button>
      </div>
      <div className="max-h-60 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1 pr-2">시각</th>
              <th className="py-1 pr-2">테이블</th>
              <th className="py-1 pr-2">액션</th>
              <th className="py-1 pr-2">대상키</th>
              <th className="py-1">실행자</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                onClick={() => void openDetail(r.id)}
                title="클릭하여 변경 전/후 JSON 상세 보기"
                className="cursor-pointer border-b border-slate-100 hover:bg-blue-50/50"
              >
                <td className="py-1 pr-2 text-[11px] text-slate-500">
                  {String(r.createdAt ?? "").slice(0, 19).replace("T", " ")}
                </td>
                <td className="py-1 pr-2 font-mono text-[11px]">{r.tableName}</td>
                <td className="py-1 pr-2 text-[11px] font-semibold">{r.action}</td>
                <td className="py-1 pr-2 font-mono text-[11px]" title={String(r.pkValue ?? "")}>
                  {String(r.pkValue ?? "").slice(0, 12)}
                </td>
                <td className="py-1 font-mono text-[11px] text-slate-500" title={String(r.actorSub ?? "")}>
                  {String(r.actorSub ?? "").slice(0, 10)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-center text-[11px] text-slate-400">
                  조건에 맞는 감사로그가 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                감사로그 상세 · {detail.tableName} ({detail.action})
              </h4>
              <button type="button" onClick={() => setDetail(null)} className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200">
                닫기
              </button>
            </div>
            <div className="mb-3 rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
              법인: <b>{detail.companyCode ?? "-"}</b> · 공장: <b>{detail.plantCode ?? "-"}</b> · 대상키:{" "}
              <span className="font-mono">{detail.pkValue ?? "-"}</span> · 실행자:{" "}
              <span className="font-mono">{detail.actorSub ?? "-"}</span> · 시각:{" "}
              {String(detail.createdAt ?? "").slice(0, 19).replace("T", " ")}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>Before JSON</span>
                  <button
                    type="button"
                    onClick={() => copyJson("before", detail.beforeJson)}
                    className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedKey === "before" ? "복사됨 ✓" : "Before 복사"}
                  </button>
                </div>
                <pre className="max-h-64 overflow-auto rounded-lg bg-slate-900 p-2.5 text-[11px] text-slate-100">
                  {JSON.stringify(detail.beforeJson ?? null, null, 2)}
                </pre>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>After JSON</span>
                  <button
                    type="button"
                    onClick={() => copyJson("after", detail.afterJson)}
                    className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedKey === "after" ? "복사됨 ✓" : "After 복사"}
                  </button>
                </div>
                <pre className="max-h-64 overflow-auto rounded-lg bg-slate-900 p-2.5 text-[11px] text-emerald-200">
                  {JSON.stringify(detail.afterJson ?? null, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function MissingStdCostPanel({
  token,
  companyCode,
  periodKey,
}: {
  token: string | null;
  companyCode: string;
  periodKey: string;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [baseCost, setBaseCost] = useState("0");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<{ items?: any[] }>(
        `/api/v1/finance/missing-std-costs?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`,
        {},
        token,
      );
      setRows(Array.isArray(res?.items) ? res.items : []);
    } catch {
      // silent
    }
  }, [token, companyCode, periodKey]);

  useEffect(() => {
    void load();
  }, [load]);

  async function seedDrafts() {
    if (!token) return;
    if (!window.confirm(`${companyCode} 법인의 ${periodKey} 미등록 품목에 기본단가 ${baseCost}원으로 초안 표준원가를 일괄 등록하시겠습니까?`)) return;
    setMsg("");
    try {
      const res = await erpFetch<{ inserted?: number }>(
        "/api/v1/finance/missing-std-costs/seed-drafts",
        { method: "POST", body: JSON.stringify({ companyCode, periodKey, baseCost: Number(baseCost) || 0 }) },
        token,
      );
      setMsg(`초안 표준원가 ${res?.inserted ?? 0}건 등록 완료`);
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  const kw = search.trim().toLowerCase();
  const filteredRows = rows.filter((r) => {
    if (typeFilter !== "ALL" && r.itemType !== typeFilter) return false;
    if (kw) {
      const code = String(r.itemCode ?? "").toLowerCase();
      const name = String(r.itemName ?? "").toLowerCase();
      if (!code.includes(kw) && !name.includes(kw)) return false;
    }
    return true;
  });

  return (
    <div id="mfg-missing-cost" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          표준원가 미등록 · 0원 품목 검출 ({periodKey} · Ops Wave 5·7·11·13·17·25·26)
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            {filteredRows.length} / {rows.length}건
          </span>
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="품목코드/명 검색..."
            aria-label="품목코드 또는 품목명 검색"
            className="w-32 rounded border border-slate-300 px-2 py-0.5 text-[11px]"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="품목유형 필터"
            className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
          >
            <option value="ALL">전체 유형</option>
            <option value="PRODUCT">PRODUCT</option>
            <option value="COMPONENT">COMPONENT</option>
            <option value="RAW">RAW</option>
            <option value="CONSUMABLE">CONSUMABLE</option>
          </select>
          <label className="flex items-center gap-1 text-[11px] text-slate-600">
            기본단가
            <input
              type="number"
              min={0}
              value={baseCost}
              onChange={(e) => setBaseCost(e.target.value)}
              className="w-20 rounded border border-slate-300 px-1.5 py-0.5 text-right text-xs"
            />
          </label>
          <button
            type="button"
            disabled={!token || rows.length === 0}
            title="미등록 품목에 입력된 기본단가로 초안 표준원가를 일괄 생성합니다"
            onClick={() => void seedDrafts()}
            className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
          >
            일괄 초안 등록
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `missing-std-costs-${companyCode}-${periodKey}-${typeFilter}.csv`,
                ["품목코드", "품목명", "유형", "상태", "구분"],
                filteredRows.map((r) => [r.itemCode, r.itemName, r.itemType, r.status, r.issueType]),
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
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
              setSearch("");
              setTypeFilter("ALL");
              setBaseCost("0");
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            초기화
          </button>
        </div>
      </div>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="max-h-52 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] text-slate-500">
              <th className="py-1 pr-2">품목코드</th>
              <th className="py-1 pr-2">품목명</th>
              <th className="py-1 pr-2">유형</th>
              <th className="py-1 pr-2">상태</th>
              <th className="py-1">구분</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => (
              <tr key={r.itemId} className="border-b border-slate-100">
                <td className="py-1 pr-2 font-mono text-[11px]">{r.itemCode}</td>
                <td className="py-1 pr-2">{r.itemName}</td>
                <td className="py-1 pr-2">{r.itemType}</td>
                <td className="py-1 pr-2">{r.status}</td>
                <td className="py-1">
                  <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                    {r.issueType}
                  </span>
                </td>
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3 text-center text-[11px] text-slate-400">
                  표준원가가 미등록되거나 0원인 품목이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
