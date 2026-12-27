// Wave D (더존 한국형 그리드 UX): 인라인 셀 편집 + Enter/Tab/방향키 이동 + Excel 다중행 붙여넣기(onPaste)
"use client";

import React, { useRef, useState } from "react";
import { downloadCsv } from "../lib/csv";

export interface SmartGridCol {
  key: string;
  label: string;
  placeholder?: string;
  align?: "left" | "right";
  type?: "text" | "number";
}

interface SmartGridProps {
  title: string;
  columns: SmartGridCol[];
  rows: Record<string, string>[];
  onChange: (rows: Record<string, string>[]) => void;
  onSave?: (rows: Record<string, string>[]) => Promise<void> | void;
  disabled?: boolean;
  hint?: string;
}

export function SmartGrid({
  title,
  columns,
  rows,
  onChange,
  onSave,
  disabled,
  hint,
}: SmartGridProps) {
  const [status, setStatus] = useState("");
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  function updateCell(rIdx: number, key: string, val: string) {
    const next = rows.map((row, i) => (i === rIdx ? { ...row, [key]: val } : row));
    onChange(next);
  }

  function addRow() {
    const empty: Record<string, string> = {};
    for (const c of columns) empty[c.key] = "";
    onChange([...rows, empty]);
  }

  function removeRow(rIdx: number) {
    onChange(rows.filter((_, i) => i !== rIdx));
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>, startRow: number, startCol: number) {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\t") && !text.includes("\n")) return;
    e.preventDefault();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.length > 0);
    if (!lines.length) return;

    const next = [...rows];
    while (next.length < startRow + lines.length) {
      const empty: Record<string, string> = {};
      for (const c of columns) empty[c.key] = "";
      next.push(empty);
    }
    lines.forEach((line, rOff) => {
      const cells = line.split("\t");
      cells.forEach((val, cOff) => {
        const col = columns[startCol + cOff];
        if (col) next[startRow + rOff][col.key] = val.trim();
      });
    });
    onChange(next);
    setStatus(`Excel 붙여넣기 완료: ${lines.length}행 반영`);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, rIdx: number, cIdx: number) {
    let nr = rIdx;
    let nc = cIdx;
    if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      nr = rIdx + 1;
      if (nr >= rows.length && e.key === "Enter") addRow();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nr = Math.max(0, rIdx - 1);
    } else if (e.key === "ArrowRight") {
      nc = Math.min(columns.length - 1, cIdx + 1);
    } else if (e.key === "ArrowLeft") {
      nc = Math.max(0, cIdx - 1);
    } else {
      return;
    }
    const target = inputRefs.current[`${nr}-${nc}`];
    if (target) target.focus();
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold text-slate-900">{title}</h3>
          {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => {
              onChange([...rows, { ...rows[rows.length - 1] }]);
              setStatus("마지막 행 복제 완료");
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            행 복제
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => {
              onChange([]);
              setStatus("그리드 초기화 완료");
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={addRow}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            + 행 추가
          </button>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => {
              downloadCsv(
                `${title.replace(/[^a-zA-Z0-9가-힣_-]/g, "_") || "grid"}.csv`,
                columns.map((c) => c.label),
                rows.map((r) => columns.map((c) => r[c.key] ?? "")),
              );
              setStatus(`CSV 내보내기 완료 (${rows.length}행)`);
            }}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            CSV 내보내기
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            일괄 인쇄
          </button>
          {onSave && (
            <button
              type="button"
              disabled={disabled || rows.length === 0}
              onClick={async () => {
                await onSave(rows);
                setStatus(`저장 요청 완료 (${rows.length}행)`);
              }}
              className="rounded bg-tabactive px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
            >
              일괄 저장
            </button>
          )}
        </div>
      </div>
      {status && <div className="mb-2 text-[11px] font-semibold text-emerald-700">{status}</div>}
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] text-slate-600">
            <tr>
              <th className="w-8 border-b border-slate-200 px-2 py-1.5 text-center">#</th>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`border-b border-slate-200 px-2 py-1.5 ${c.align === "right" ? "text-right" : ""}`}
                >
                  {c.label}
                </th>
              ))}
              <th className="w-10 border-b border-slate-200 px-2 py-1.5 text-center">삭제</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-slate-100 last:border-b-0">
                <td className="px-2 py-1 text-center font-mono text-[11px] text-slate-400">{rIdx + 1}</td>
                {columns.map((c, cIdx) => (
                  <td key={c.key} className="p-0.5">
                    <input
                      ref={(el) => {
                        inputRefs.current[`${rIdx}-${cIdx}`] = el;
                      }}
                      type={c.type === "number" ? "number" : "text"}
                      step="any"
                      value={row[c.key] ?? ""}
                      placeholder={c.placeholder}
                      onChange={(e) => updateCell(rIdx, c.key, e.target.value)}
                      onPaste={(e) => handlePaste(e, rIdx, cIdx)}
                      onKeyDown={(e) => handleKeyDown(e, rIdx, cIdx)}
                      className={`w-full rounded px-2 py-1 text-xs outline-none focus:bg-blue-50 focus:ring-1 focus:ring-tabactive ${
                        c.align === "right" ? "text-right tabular-nums" : ""
                      }`}
                    />
                  </td>
                ))}
                <td className="px-2 py-1 text-center">
                  <button
                    type="button"
                    onClick={() => removeRow(rIdx)}
                    className="text-[11px] text-slate-400 hover:text-red-600"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 2} className="px-3 py-4 text-center text-[11px] text-slate-400">
                  `+ 행 추가`를 클릭하거나 Excel에서 복사(Ctrl+C) 후 셀에 붙여넣기(Ctrl+V)하세요.
                </td>
              </tr>
            )}
          </tbody>
          {rows.length > 0 && columns.some((c) => c.type === "number") && (
            <tfoot className="bg-slate-50 text-[11px] font-bold text-slate-700">
              <tr className="border-t border-slate-200">
                <td className="px-2 py-1.5 text-center">합</td>
                {columns.map((c) => {
                  if (c.type !== "number") return <td key={c.key} className="px-2 py-1.5" />;
                  const sum = rows.reduce((acc, r) => acc + (Number(r[c.key]) || 0), 0);
                  return (
                    <td key={c.key} className="px-2 py-1.5 text-right tabular-nums">
                      {sum.toLocaleString("ko-KR")}
                    </td>
                  );
                })}
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
