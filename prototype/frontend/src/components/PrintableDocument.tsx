// 인쇄/PDF 공용 서식 렌더러 (ERP Portal 이식 — 브라우저 네이티브 인쇄 + PDF 저장 지원).
import { useEffect } from 'react'
import { createPortal } from 'react-dom'

export interface PrintMeta {
  label: string
  value: string
}

export interface PrintColumn {
  key: string
  label: string
  align?: 'right' | 'center'
}

export interface PrintDoc {
  title: string
  docNo: string
  issuedAt: string
  counterpartyLabel?: string
  counterparty?: PrintMeta[]
  meta?: PrintMeta[]
  columns?: PrintColumn[]
  rows?: Record<string, string | number>[]
  totals?: PrintMeta[]
  note?: string
  signatures?: string[]
}

interface Props {
  doc: PrintDoc | null
  onDone: () => void
}

const cell = 'border border-slate-400 px-2 py-1'

export default function PrintableDocument({ doc, onDone }: Props) {
  useEffect(() => {
    if (!doc) return
    const id = requestAnimationFrame(() => {
      window.print()
      onDone()
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc])

  if (!doc) return null

  return createPortal(
    <div
      className="print-root bg-white text-black p-6"
      style={{ fontFamily: "system-ui, 'Malgun Gothic', sans-serif" }}
    >
      <div className="text-[11px] leading-relaxed">
        <h1 className="text-center text-[20px] font-bold tracking-[0.25em] mb-3">{doc.title}</h1>
        <div className="flex justify-between items-end mb-2 text-[10px]">
          <span>
            문서번호: <b className="font-mono">{doc.docNo}</b>
          </span>
          <span>발행일: {doc.issuedAt}</span>
        </div>

        <div className="flex gap-3 mb-3">
          {doc.counterparty && doc.counterparty.length > 0 && (
            <div className="flex-1 border border-slate-400">
              <div className="bg-slate-100 border-b border-slate-400 px-2 py-1 font-bold">
                {doc.counterpartyLabel ?? '거래처'}
              </div>
              <table className="w-full">
                <tbody>
                  {doc.counterparty.map((m) => (
                    <tr key={m.label}>
                      <th className="bg-slate-50 border-t border-slate-300 px-2 py-1 text-left w-24 font-semibold">
                        {m.label}
                      </th>
                      <td className="border-t border-slate-300 px-2 py-1">{m.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {doc.meta && doc.meta.length > 0 && (
            <div className="flex-1 border border-slate-400">
              <div className="bg-slate-100 border-b border-slate-400 px-2 py-1 font-bold">문서 정보</div>
              <table className="w-full">
                <tbody>
                  {doc.meta.map((m) => (
                    <tr key={m.label}>
                      <th className="bg-slate-50 border-t border-slate-300 px-2 py-1 text-left w-24 font-semibold">
                        {m.label}
                      </th>
                      <td className="border-t border-slate-300 px-2 py-1">{m.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {doc.columns && doc.rows && (
          <table className="w-full border-collapse border border-slate-400 mb-3">
            <thead>
              <tr className="bg-slate-100">
                {doc.columns.map((c) => (
                  <th
                    key={c.key}
                    className={`${cell} ${
                      c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'
                    }`}
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {doc.rows.map((row, idx) => (
                <tr key={idx}>
                  {doc.columns!.map((c) => (
                    <td
                      key={c.key}
                      className={`${cell} ${
                        c.align === 'right' ? 'text-right font-mono' : c.align === 'center' ? 'text-center' : 'text-left'
                      }`}
                    >
                      {row[c.key] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {doc.totals && doc.totals.length > 0 && (
          <div className="flex justify-end mb-3">
            <table className="border border-slate-400 min-w-[260px]">
              <tbody>
                {doc.totals.map((t) => (
                  <tr key={t.label}>
                    <th className="bg-slate-50 border border-slate-300 px-2 py-1 text-left font-semibold">{t.label}</th>
                    <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold">{t.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {doc.note && <div className="border border-slate-300 p-2 mb-3 text-[10px]">비고: {doc.note}</div>}

        {doc.signatures && doc.signatures.length > 0 && (
          <div className="flex justify-end mt-4">
            <table className="border border-slate-400">
              <thead>
                <tr className="bg-slate-100">
                  {doc.signatures.map((s) => (
                    <th key={s} className="border border-slate-400 px-4 py-1 text-center font-semibold">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {doc.signatures.map((s) => (
                    <td key={s} className="border border-slate-400 h-12 w-20" />
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
