// UNIERP 스타일 콤팩트 조회조건 바 + UTF-8 BOM CSV 내보내기 유틸
import { Download, RotateCcw, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
) {
  const escape = (v: string | number | null | undefined) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  const lines = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))]
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

interface Props {
  keyword: string
  onKeywordChange: (v: string) => void
  keywordPlaceholder?: string
  status?: string
  onStatusChange?: (v: string) => void
  statusOptions?: Array<{ value: string; label: string }>
  dateFrom?: string
  dateTo?: string
  onDateFromChange?: (v: string) => void
  onDateToChange?: (v: string) => void
  onReset?: () => void
  onExportCsv?: () => void
  rightSlot?: React.ReactNode
}

export function ListFilterBar({
  keyword,
  onKeywordChange,
  keywordPlaceholder = '번호·거래처 검색...',
  status,
  onStatusChange,
  statusOptions,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onReset,
  onExportCsv,
  rightSlot,
}: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border-default bg-[#f8fafd] px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <Input
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder={keywordPlaceholder}
            className="h-8 w-48 pl-7 text-xs"
          />
        </div>
        {statusOptions && onStatusChange && (
          <select
            value={status ?? 'ALL'}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-8 rounded-control border border-border-default bg-card px-2 text-xs text-text-primary"
          >
            <option value="ALL">상태 전체</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        )}
        {onDateFromChange && onDateToChange && (
          <div className="flex items-center gap-1 text-xs text-text-secondary">
            <input
              type="date"
              value={dateFrom ?? ''}
              onChange={(e) => onDateFromChange(e.target.value)}
              className="h-8 rounded-control border border-border-default bg-card px-2 text-xs text-text-primary"
            />
            <span>~</span>
            <input
              type="date"
              value={dateTo ?? ''}
              onChange={(e) => onDateToChange(e.target.value)}
              className="h-8 rounded-control border border-border-default bg-card px-2 text-xs text-text-primary"
            />
          </div>
        )}
        {onReset && (
          <Button type="button" size="sm" variant="ghost" onClick={onReset} className="h-8 px-2 text-xs">
            <RotateCcw size={12} className="mr-1" /> 초기화
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        {rightSlot}
        {onExportCsv && (
          <Button type="button" size="sm" variant="outline" onClick={onExportCsv} className="h-8 text-xs">
            <Download size={12} className="mr-1" /> CSV
          </Button>
        )}
      </div>
    </div>
  )
}
