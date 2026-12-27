// Wave K (더존 한국형 정형 A4 출력 양식): 거래명세서 · 발주서 · 회계전표 · CoA 성적서
"use client";

import React from "react";

export type PrintDocType = "STATEMENT" | "PO" | "JOURNAL" | "COA";

interface PrintDocumentProps {
  type: PrintDocType;
  docNo: string;
  companyName?: string;
  partnerName?: string;
  date?: string;
  amount?: number;
  note?: string;
  onClose: () => void;
}

const TITLES: Record<PrintDocType, string> = {
  STATEMENT: "거래명세서 (공급받는자 보관용)",
  PO: "구매발주서 (PURCHASE ORDER)",
  JOURNAL: "회계전표 (JOURNAL VOUCHER)",
  COA: "품질검사성적서 (Certificate of Analysis)",
};

export function PrintDocument({
  type,
  docNo,
  companyName = "AX 전자제조(주)",
  partnerName = "-",
  date = new Date().toISOString().slice(0, 10),
  amount = 0,
  note = "",
  onClose,
}: PrintDocumentProps) {
  const vat = Math.round(amount * 0.1);
  const total = amount + vat;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-10" onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded-xl bg-white p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print mb-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded bg-tabactive px-4 py-1.5 text-xs font-semibold text-white"
          >
            A4 인쇄
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            닫기
          </button>
        </div>

        <div className="border-2 border-slate-900 p-6 text-xs text-slate-900">
          <h1 className="border-b-2 border-slate-900 pb-2 text-center text-lg font-extrabold tracking-wide">
            {TITLES[type]}
          </h1>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div><strong>문서번호</strong> {docNo}</div>
              <div><strong>작성일자</strong> {date}</div>
              <div><strong>거래처</strong> {partnerName}</div>
            </div>
            <div className="rounded border border-slate-400 p-2.5">
              <div className="font-bold">공급자 / 발행처</div>
              <div className="mt-1">{companyName}</div>
              <div className="text-[11px] text-slate-600">등록번호: 120-81-00000 · KR_VAT_10</div>
            </div>
          </div>

          <table className="mt-5 w-full border-collapse border border-slate-500 text-xs">
            <thead className="bg-slate-100">
              <tr>
                <th className="border border-slate-500 px-2 py-1.5 text-left">항목</th>
                <th className="border border-slate-500 px-2 py-1.5 text-right">공급가액</th>
                <th className="border border-slate-500 px-2 py-1.5 text-right">부가세 (10%)</th>
                <th className="border border-slate-500 px-2 py-1.5 text-right">합계금액</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-500 px-2 py-3">{note || `${TITLES[type]} 정산 내역`}</td>
                <td className="border border-slate-500 px-2 py-3 text-right tabular-nums">{amount.toLocaleString("ko-KR")}</td>
                <td className="border border-slate-500 px-2 py-3 text-right tabular-nums">{vat.toLocaleString("ko-KR")}</td>
                <td className="border border-slate-500 px-2 py-3 text-right font-bold tabular-nums">{total.toLocaleString("ko-KR")}</td>
              </tr>
            </tbody>
          </table>

          <div className="mt-8 flex justify-end gap-8 text-[11px]">
            <div className="text-center">
              <div className="mb-6 text-slate-500">담당자</div>
              <div className="border-t border-slate-400 px-6 pt-1">(서명/인)</div>
            </div>
            <div className="text-center">
              <div className="mb-6 text-slate-500">승인자</div>
              <div className="border-t border-slate-400 px-6 pt-1">(직인)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
