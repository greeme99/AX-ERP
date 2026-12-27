// Batch 17 Final Benchmark Excellence Gate Panel:
// 10-point live cross-domain integrity & governance check across all remaining benchmark domains
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { erpFetch } from "../lib/api";

export function BenchmarkIntegrityGatePanel({ token, companyCode }: { token: string | null; companyCode: string }) {
  const [data, setData] = useState<any>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setData(await erpFetch<any>(`/api/v1/system/benchmark-integrity-gate?companyCode=${encodeURIComponent(companyCode)}`, {}, token));
    } catch {
      // silent
    }
  }, [token, companyCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const checks: any[] = Array.isArray(data?.checks) ? data.checks : [];
  const allPassed = data ? Boolean(data.allPassed) : false;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-900">
          전사 10대 도메인 무결성 · 거버넌스 게이트 (Batch 17)
          <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${allPassed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
            {data?.passedChecks ?? 0} / {data?.totalChecks ?? 10} PASS
          </span>
        </h3>
        <button type="button" onClick={() => void load()} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">재검사</button>
      </div>
      {checks.length === 0 ? (
        <div className="py-2 text-center text-[11px] text-slate-400">{token ? "검사 결과가 없습니다." : "로그인 후 조회 가능합니다."}</div>
      ) : (
        <div className="grid grid-cols-2 gap-2 text-[11px] md:grid-cols-5">
          {checks.map((c) => (
            <div
              key={c.id}
              className={`rounded-lg border p-2 ${c.pass ? "border-emerald-200 bg-emerald-50/40" : "border-rose-200 bg-rose-50/40"}`}
            >
              <div className="flex items-center justify-between font-mono font-bold">
                <span>{c.tcode}</span>
                <span className={c.pass ? "text-emerald-700" : "text-rose-700"}>{c.pass ? "PASS" : "FAIL"}</span>
              </div>
              <div className="mt-0.5 text-slate-600">{c.label}: <b className="font-mono">{c.value}</b></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
