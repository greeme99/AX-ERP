// SAP Fiori List Report 공통 패턴 컴포넌트
"use client";

import React from "react";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

interface ListReportProps<T> {
  title: string;
  filterText: string;
  onFilterChange: (value: string) => void;
  columns: ColumnDef<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onSelectRow?: (row: T) => void;
  emptyMessage?: string;
}

export function ListReport<T>({
  title,
  filterText,
  onFilterChange,
  columns,
  rows,
  rowKey,
  onSelectRow,
  emptyMessage = "조회된 데이터가 없습니다.",
}: ListReportProps<T>) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <input
          type="search"
          value={filterText}
          onChange={(e) => onFilterChange(e.target.value)}
          placeholder="검색어 필터"
          className="w-60 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-tabactive focus:outline-none"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-600">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`border-b border-slate-200 px-4 py-2.5 font-semibold ${
                    c.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-slate-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={() => onSelectRow?.(row)}
                  className={
                    onSelectRow
                      ? "cursor-pointer border-b border-slate-100 hover:bg-blue-50/50"
                      : "border-b border-slate-100"
                  }
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={`px-4 py-2.5 ${
                        c.align === "right" ? "text-right tabular-nums" : "text-left"
                      }`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-100 px-5 py-2 text-xs text-slate-500">
        총 {rows.length}건
      </div>
    </div>
  );
}
