// Wave G (더존 한국형 ObjectPage): 4탭 상세(헤더 요약 · 원본 데이터 · 결재이력 · 감사이력) + 정형 인쇄
"use client";

import React, { useState } from "react";

interface TabbedObjectPageProps {
  title: string;
  docStatus?: string;
  approvalStatus?: string;
  data: Record<string, unknown>;
  onBack: () => void;
}

export function TabbedObjectPage({
  title,
  docStatus,
  approvalStatus,
  data,
  onBack,
}: TabbedObjectPageProps) {
  const [activeTab, setActiveTab] = useState<"header" | "json" | "approval" | "audit">("header");

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="no-print rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            ← 목록으로
          </button>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {docStatus && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
              문서 · {docStatus}
            </span>
          )}
          {approvalStatus && (
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-purple-800">
              결재 · {approvalStatus}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          정형 인쇄 (A4)
        </button>
      </div>

      <div className="no-print flex gap-1 border-b border-slate-200 bg-slate-50 px-5 pt-2">
        {[
          { key: "header", label: "헤더 요약" },
          { key: "json", label: "전체 필드" },
          { key: "approval", label: "결재선 · 이력" },
          { key: "audit", label: "감사이력" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as any)}
            className={`rounded-t-lg px-3.5 py-1.5 text-xs font-bold ${
              activeTab === t.key
                ? "border border-b-0 border-slate-200 bg-white text-tabactive"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-5 text-xs">
        {activeTab === "header" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(data)
              .filter(([, v]) => v === null || typeof v !== "object")
              .slice(0, 18)
              .map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">{k}</div>
                  <div className="mt-0.5 break-all font-medium text-slate-900">{String(v ?? "-")}</div>
                </div>
              ))}
          </div>
        )}
        {activeTab === "json" && (
          <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-[11px] text-slate-100">
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
        {activeTab === "approval" && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700">
            <div className="font-semibold">결재 상태</div>
            <div className="mt-1">현재 문서의 결재 상태는 <strong>{approvalStatus ?? "NONE"}</strong>이며, 문서 상태(<strong>{docStatus ?? "-"}</strong>)와 독립된 상태머신으로 관리됩니다.</div>
          </div>
        )}
        {activeTab === "audit" && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700">
            <div className="font-semibold">감사 추적</div>
            <div className="mt-1">이 레코드의 변경 이력(before/after JSON)은 <strong>시스템 &gt; 감사로그 (SY-007)</strong>에서 통합 조회됩니다.</div>
          </div>
        )}
      </div>
    </section>
  );
}
