// Wave Q~T UI Panels: Fixed Assets & Depreciation (AS01/AFAB), BEP & Segment P&L,
// MFDS UDI Label Print History, Audit Bundle Export, Global Shortcut Cheatsheet Modal
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

const fmt = (v: unknown) => Number(v ?? 0).toLocaleString("ko-KR");

interface BaseProps {
  token: string | null;
  companyCode: string;
  periodKey: string;
}

export function FixedAssetsPanel({ token, companyCode, periodKey }: BaseProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [assetName, setAssetName] = useState("");
  const [acqCost, setAcqCost] = useState("");
  const [salvage, setSalvage] = useState("0");
  const [life, setLife] = useState("60");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/hr/assets?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
      setRows(Array.isArray(res) ? res : []);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !assetName.trim() || !acqCost) return;
    try {
      setMsg("");
      const res = await erpFetch<any>("/api/v1/hr/assets", {
        method: "POST",
        body: JSON.stringify({
          companyCode,
          assetName: assetName.trim(),
          acquisitionCost: Number(acqCost),
          salvageValue: Number(salvage || 0),
          usefulLifeMonths: Number(life || 60),
        }),
      }, token);
      setMsg(`자산 등록 완료: ${res.assetNo} (월 상각액 ${fmt(res.monthlyDepreciation)})`);
      setAssetName("");
      setAcqCost("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function runDep(dryRun: boolean) {
    if (!token) return;
    try {
      setMsg("");
      const res = await erpFetch<any>("/api/v1/finance/depreciation-run", {
        method: "POST",
        body: JSON.stringify({ companyCode, periodKey, dryRun }),
      }, token);
      setPreview(res);
      if (!dryRun) {
        setMsg(`감가상각 확정 완료 (${periodKey}): ${res.assetCount}건 / 합계 ${fmt(res.totalDepreciation)}`);
        await load();
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-slate-900">고정자산 마스터 · 정액법 감가상각 (Wave Q · AS01/AFAB · {periodKey})</h3>
          <p className="text-[11px] text-slate-500">월 상각액 = (취득원가 − 잔존가액) ÷ 내용연수(개월) · 전표 미리보기 후 확정</p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" disabled={!token} onClick={() => void runDep(true)} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 disabled:opacity-50">분개 미리보기</button>
          <button type="button" disabled={!token} onClick={() => void runDep(false)} className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50">상각 확정</button>
        </div>
      </div>
      <form onSubmit={addAsset} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-5">
        <input value={assetName} onChange={(e) => setAssetName(e.target.value)} placeholder="자산명 (예: SMT 마운터)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={acqCost} onChange={(e) => setAcqCost(e.target.value)} placeholder="취득원가" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" step="any" value={salvage} onChange={(e) => setSalvage(e.target.value)} placeholder="잔존가액" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={life} onChange={(e) => setLife(e.target.value)} placeholder="내용연수(개월)" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">자산 등록</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      {preview && (
        <div className="mb-3 rounded border border-blue-200 bg-blue-50 p-2.5 text-[11px]">
          <b>{preview.dryRun ? "전표 미리보기" : "확정 결과"} ({preview.periodKey})</b> — 대상 {preview.assetCount}건 · 합계 <b>{fmt(preview.totalDepreciation)}</b>
          <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-slate-700">
            {(preview.journalPreview ?? []).map((j: any, i: number) => (
              <span key={i}>{j.side}) {j.account}: {fmt(j.amount)}</span>
            ))}
          </div>
        </div>
      )}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">자산번호</th><th className="px-2 py-1.5">자산명</th><th className="px-2 py-1.5 text-right">취득원가</th><th className="px-2 py-1.5 text-right">월상각액</th><th className="px-2 py-1.5 text-right">누계상각</th><th className="px-2 py-1.5 text-right">장부가액</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.assetNo}</td>
                <td className="px-2 py-1.5">{r.assetName}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.acquisitionCost)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.monthlyDepreciation)}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{fmt(r.accumulatedDepreciation)}</td>
                <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{fmt(r.bookValue)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-3 text-center text-[11px] text-slate-400">등록된 고정자산이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BepSegmentPlPanel({ token, companyCode, periodKey }: BaseProps) {
  const [revenue, setRevenue] = useState("100000000");
  const [varCost, setVarCost] = useState("60000000");
  const [fixCost, setFixCost] = useState("20000000");
  const [bep, setBep] = useState<any>(null);
  const [seg, setSeg] = useState<any>(null);
  const [err, setErr] = useState("");

  const loadSeg = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any>(`/api/v1/finance/segment-pl?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      setSeg(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }, [token, companyCode, periodKey]);

  useEffect(() => {
    void loadSeg();
  }, [loadSeg]);

  async function calcBep(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    try {
      setErr("");
      const res = await erpFetch<any>("/api/v1/finance/bep-analysis", {
        method: "POST",
        body: JSON.stringify({ revenue: Number(revenue), variableCost: Number(varCost), fixedCost: Number(fixCost) }),
      }, token);
      setBep(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-bold text-slate-900">손익분기점(BEP) · 부문별 손익계산서 (Wave R · {periodKey})</h3>
        <button type="button" onClick={() => void loadSeg()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">부문 손익 조회</button>
      </div>
      <form onSubmit={calcBep} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
        <input type="number" value={revenue} onChange={(e) => setRevenue(e.target.value)} placeholder="매출액" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={varCost} onChange={(e) => setVarCost(e.target.value)} placeholder="변동비" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" value={fixCost} onChange={(e) => setFixCost(e.target.value)} placeholder="고정비" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">BEP 산출</button>
      </form>
      {err && <div className="mb-2 text-[11px] text-red-600">{err}</div>}
      {bep && (
        <div className="mb-3 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
          <div className="rounded border border-slate-200 bg-slate-50 p-2">공헌이익률 <b className="ml-1 tabular-nums">{bep.contributionMarginRatioPct}%</b></div>
          <div className="rounded border border-indigo-200 bg-indigo-50 p-2 text-indigo-900">BEP 매출액 <b className="ml-1 tabular-nums">{fmt(bep.bepRevenue)}</b></div>
          <div className="rounded border border-emerald-200 bg-emerald-50 p-2 text-emerald-900">영업이익 <b className="ml-1 tabular-nums">{fmt(bep.operatingProfit)}</b></div>
          <div className="rounded border border-blue-200 bg-blue-50 p-2 text-blue-900">안전여유율 <b className="ml-1 tabular-nums">{bep.marginOfSafetyPct}%</b></div>
        </div>
      )}
      {seg?.segments?.map((s: any, i: number) => (
        <div key={i} className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
          <b>{s.segment}</b> — 매출 {fmt(s.revenue)} − 변동비 {fmt(s.variableCost)} = 공헌이익 <b>{fmt(s.contributionMargin)}</b> − 감가상각고정비 {fmt(s.fixedDepreciationCost)} = 영업이익 <b>{fmt(s.operatingProfit)}</b>
        </div>
      ))}
    </div>
  );
}

export function UdiLabelsPanel({ token, companyCode }: Omit<BaseProps, "periodKey">) {
  const [rows, setRows] = useState<any[]>([]);
  const [udiCode, setUdiCode] = useState("");
  const [itemCode, setItemCode] = useState("");
  const [lotNo, setLotNo] = useState("");
  const [copies, setCopies] = useState("1");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const res = await erpFetch<any[]>(`/api/v1/quality/udi-labels?companyCode=${encodeURIComponent(companyCode)}`, {}, token);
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
    if (!token || !udiCode.trim() || !itemCode.trim() || !lotNo.trim()) return;
    try {
      setMsg("");
      await erpFetch("/api/v1/quality/udi-labels", {
        method: "POST",
        body: JSON.stringify({ companyCode, regulator: "MFDS", udiCode: udiCode.trim(), itemCode: itemCode.trim(), lotNo: lotNo.trim(), copies: Number(copies || 1) }),
      }, token);
      setMsg("MFDS UDI 라벨 발행 이력이 기록되었습니다.");
      setUdiCode("");
      setLotNo("");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-2 text-xs font-bold text-slate-900">MFDS UDI 출하 라벨 발행 이력 (Wave T · FDA/EU_MDR 확장 구조)</h3>
      <form onSubmit={submit} className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-5">
        <input value={udiCode} onChange={(e) => setUdiCode(e.target.value)} placeholder="UDI 코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={itemCode} onChange={(e) => setItemCode(e.target.value)} placeholder="품목코드" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input value={lotNo} onChange={(e) => setLotNo(e.target.value)} placeholder="LOT 번호" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <input type="number" min="1" value={copies} onChange={(e) => setCopies(e.target.value)} placeholder="매수" className="rounded border border-slate-300 px-2 py-1.5 text-xs" />
        <button type="submit" disabled={!token} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">발행 기록</button>
      </form>
      {msg && <div className="mb-2 text-[11px] font-semibold text-blue-700">{msg}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr><th className="px-2 py-1.5">규제</th><th className="px-2 py-1.5">UDI</th><th className="px-2 py-1.5">품목</th><th className="px-2 py-1.5">LOT</th><th className="px-2 py-1.5 text-right">매수</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="px-2 py-1.5"><span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">{r.regulator}</span></td>
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.udiCode}</td>
                <td className="px-2 py-1.5">{r.itemCode}</td>
                <td className="px-2 py-1.5 font-mono text-[11px]">{r.lotNo}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.copies}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-3 py-3 text-center text-[11px] text-slate-400">발행된 UDI 라벨 이력이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AuditBundleButton({ token, companyCode, periodKey }: BaseProps) {
  const [msg, setMsg] = useState("");
  async function download() {
    if (!token) return;
    try {
      setMsg("");
      const res = await erpFetch<any>(`/api/v1/system/audit-bundle?companyCode=${encodeURIComponent(companyCode)}&periodKey=${encodeURIComponent(periodKey)}`, {}, token);
      const blob = new Blob([JSON.stringify(res, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-bundle-${companyCode}-${periodKey}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg(`감사패키지 내보내기 완료 (감사로그 ${res.summary?.auditLogs ?? 0}건 · UDI ${res.summary?.udiLabelPrints ?? 0}건)`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="text-xs text-slate-700">
        <b>규제 감사패키지 Export (Wave T)</b> — 감사로그 · 마감잠금 · 체크리스트 · MFDS UDI 이력을 단일 JSON으로 묶어 다운로드
        {msg && <span className="ml-2 font-semibold text-blue-700">{msg}</span>}
      </div>
      <button type="button" disabled={!token} onClick={() => void download()} className="rounded bg-tabactive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
        Audit Bundle JSON 다운로드
      </button>
    </div>
  );
}

export function ShortcutCheatsheetModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inInput = target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      if (e.key === "?" && !inInput) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) return null;
  const shortcuts = [
    ["?", "키보드 단축키 도움말 열기/닫기"],
    ["Ctrl + K", "T-Code / 메뉴 빠른 검색 포커스"],
    ["Enter / 방향키", "SmartGrid 셀 이동 및 다음 행 추가"],
    ["Ctrl + V", "SmartGrid Excel 다중행 붙여넣기"],
    ["Esc", "열린 모달 닫기"],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setOpen(false)}>
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">키보드 단축키 치트시트 (Wave S)</h3>
          <button type="button" onClick={() => setOpen(false)} className="text-xs text-slate-500 hover:text-slate-900">닫기 (Esc)</button>
        </div>
        <div className="space-y-2 text-xs">
          {shortcuts.map(([k, desc]) => (
            <div key={k} className="flex items-center justify-between rounded border border-slate-100 bg-slate-50 px-3 py-2">
              <kbd className="rounded border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">{k}</kbd>
              <span className="text-slate-600">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
