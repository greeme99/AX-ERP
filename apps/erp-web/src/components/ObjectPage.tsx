// SAP Fiori Object Page 공통 패턴 컴포넌트 (전표 상태와 결재 상태 분리 표시)
"use client";

import React from "react";

interface ObjectPageProps {
  title: string;
  docStatus?: string;
  approvalStatus?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ObjectPage({
  title,
  docStatus,
  approvalStatus,
  onClose,
  children,
}: ObjectPageProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          {docStatus && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              문서 · {docStatus}
            </span>
          )}
          {approvalStatus && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              결재 · {approvalStatus}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          목록으로
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
