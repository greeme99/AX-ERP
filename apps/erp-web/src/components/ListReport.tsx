// SAP Fiori List Report 공통 패턴 컴포넌트 (CSV 다운로드·인쇄·상단 액션 지원)
"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
}

export interface BulkAction<T> {
  label: string;
  onClick: (selected: T[]) => void;
}

interface ListReportProps<T> {
  title: string;
  filterText: string;
  onFilterChange: (value: string) => void;
  columns: ColumnDef<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onSelectRow?: (row: T) => void;
  onExportCsv?: () => void;
  primaryAction?: React.ReactNode;
  bulkActions?: BulkAction<T>[];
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
  onExportCsv,
  primaryAction,
  bulkActions,
  emptyMessage = "조회된 데이터가 없습니다.",
}: ListReportProps<T>) {
  const storageKey = `ax_erp_cols_${title}`;
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [showRowNum, setShowRowNum] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const hasBulk = Boolean(bulkActions && bulkActions.length > 0);
  const selectedRows = hasBulk ? rows.filter((r) => selectedKeys.has(rowKey(r))) : [];
  const allChecked = hasBulk && rows.length > 0 && selectedRows.length === rows.length;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHiddenKeys(parsed);
      } else {
        setHiddenKeys([]);
      }
    } catch {
      setHiddenKeys([]);
    }
  }, [storageKey]);

  const toggleCol = (key: string) => {
    setHiddenKeys((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const visibleCols = columns.filter((c) => !hiddenKeys.includes(c.key));
  const activeCols = visibleCols.length > 0 ? visibleCols : columns;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-5 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
            {rows.length}건
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={filterText}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder="검색어 필터..."
            className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-tabactive focus:outline-none"
          />
          <button
            type="button"
            title="현재 필터 프리셋 저장/불러오기"
            onClick={() => {
              const key = `ax_erp_preset_${title}`;
              if (filterText.trim()) {
                localStorage.setItem(key, filterText.trim());
              } else {
                const saved = localStorage.getItem(key);
                if (saved) onFilterChange(saved);
              }
            }}
            className="no-print rounded-lg border border-slate-300 px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            프리셋
          </button>
          <button
            type="button"
            title="필터 · 컬럼 · 행번호 초기화"
            onClick={() => {
              onFilterChange("");
              setHiddenKeys([]);
              setShowRowNum(false);
              setSelectedKeys(new Set());
              try {
                localStorage.removeItem(storageKey);
                localStorage.removeItem(`ax_erp_preset_${title}`);
              } catch {
                // ignore
              }
            }}
            className="no-print rounded-lg border border-slate-300 px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            초기화
          </button>
          <div className="relative no-print">
            <button
              type="button"
              onClick={() => setColMenuOpen((v) => !v)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              컬럼
            </button>
            {colMenuOpen && (
              <div className="absolute right-0 top-9 z-20 min-w-[160px] rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                <label className="mb-1 flex cursor-pointer items-center gap-2 rounded border-b border-slate-100 px-2 py-1 text-xs font-semibold hover:bg-slate-50">
                  <input type="checkbox" checked={showRowNum} onChange={() => setShowRowNum((v) => !v)} />
                  <span># 행 번호</span>
                </label>
                {columns.map((c) => (
                  <label key={c.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={!hiddenKeys.includes(c.key)}
                      onChange={() => toggleCol(c.key)}
                    />
                    <span>{c.header}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            인쇄
          </button>
          {primaryAction}
        </div>
      </div>
      <div className="overflow-x-auto">
        {hasBulk && selectedRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-blue-50 px-4 py-2 text-xs">
            <span className="font-semibold text-blue-900">{selectedRows.length}건 선택됨</span>
            <div className="flex gap-1.5">
              {bulkActions!.map((ba) => (
                <button
                  key={ba.label}
                  type="button"
                  onClick={() => {
                    ba.onClick(selectedRows);
                    setSelectedKeys(new Set());
                  }}
                  className="rounded bg-tabactive px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  {ba.label}
                </button>
              ))}
              <button type="button" onClick={() => setSelectedKeys(new Set())} className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-600">해제</button>
            </div>
          </div>
        )}
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-slate-600">
              {hasBulk && (
                <th className="w-9 border-b border-slate-200 px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={() =>
                      setSelectedKeys(allChecked ? new Set() : new Set(rows.map((r) => rowKey(r))))
                    }
                  />
                </th>
              )}
              {showRowNum && <th className="w-10 border-b border-slate-200 px-2 py-2.5 text-center text-xs font-semibold">#</th>}
              {activeCols.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap border-b border-slate-200 px-4 py-2.5 text-xs font-semibold ${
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
                  colSpan={activeCols.length + (hasBulk ? 1 : 0) + (showRowNum ? 1 : 0)}
                  className="px-4 py-8 text-center text-xs text-slate-400"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, rIdx) => {
                const rk = rowKey(row);
                return (
                <tr
                  key={rk}
                  onClick={() => onSelectRow?.(row)}
                  className={
                    onSelectRow
                      ? "cursor-pointer border-b border-slate-100 hover:bg-blue-50/50"
                      : "border-b border-slate-100"
                  }
                >
                  {hasBulk && (
                    <td className="px-3 py-2.5 text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedKeys.has(rk)}
                        onChange={() =>
                          setSelectedKeys((prev) => {
                            const next = new Set(prev);
                            if (next.has(rk)) next.delete(rk);
                            else next.add(rk);
                            return next;
                          })
                        }
                      />
                    </td>
                  )}
                  {showRowNum && <td className="px-2 py-2.5 text-center font-mono text-[11px] text-slate-400">{rIdx + 1}</td>}
                  {activeCols.map((c) => (
                    <td
                      key={c.key}
                      className={`whitespace-nowrap px-4 py-2.5 text-xs ${
                        c.align === "right" ? "text-right tabular-nums" : "text-left"
                      }`}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
