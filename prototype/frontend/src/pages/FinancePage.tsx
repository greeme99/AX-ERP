// 재무/관리회계(FI/CO) 통합 화면 — 전표관리(FI-001), 채권/채무(FI-002/003), 손익/재무상태(FI-008), 제조원가(CO-001), 결산관리(FI-007)
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StatusBadge } from '@/components/StatusBadge'
import { ListFilterBar, downloadCsv } from '@/components/ListFilterBar'
import PrintableDocument, { type PrintDoc } from '@/components/PrintableDocument'
import type { AccountingDocument } from '@/lib/types'

type FiTab = 'journals' | 'arap' | 'statements' | 'cost' | 'closing'

interface GlAccount {
  account_id: number
  code: string
  name: string
  account_type: string
}

interface AccountingDetail extends AccountingDocument {
  lines?: Array<{
    line_id: number
    account_code?: string
    account_name?: string
    debit: number
    credit: number
  }>
}

interface ArApResponse {
  ar: Array<{ ar_id: number; customer_name?: string; amount: number; status: string; invoice_date: string }>
  ap: Array<{ ap_id: number; vendor_name?: string; amount: number; status: string; invoice_date: string }>
}

interface StatementsResponse {
  pl: Array<{ label: string; value: number; highlight: boolean }>
  bs: Array<{ label: string; value: number; highlight: boolean }>
  operating_margin_pct: number
}

interface MfgCostRow {
  material_id: number
  code: string
  name: string
  material_type: string
  material_cost: number
  labor_cost: number
  overhead_cost: number
  std_cost: number
  actual_cost: number | null
  variance: number | null
}

interface ClosingStep {
  step_id: number
  period: string
  step_no: number
  step_name: string
  category: string
  status: string
  handled_by: string
  completed_at: string | null
}

interface ManualLine {
  account_code: string
  debit: number
  credit: number
}

const TABS: Array<{ key: FiTab; label: string }> = [
  { key: 'journals', label: '전표관리 (FI-001)' },
  { key: 'arap', label: '채권·채무 (FI-002/003)' },
  { key: 'statements', label: '손익·재무상태 (FI-008)' },
  { key: 'cost', label: '제조원가 (CO-001)' },
  { key: 'closing', label: '결산관리 (FI-007)' },
]

export default function FinancePage() {
  const { hasRole } = useAuth()
  const isAdmin = hasRole('관리자')
  const qc = useQueryClient()

  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<FiTab>('journals')
  useEffect(() => {
    const q = searchParams.get('tab') as FiTab | null
    if (q && TABS.some((t) => t.key === q)) setTab(q)
  }, [searchParams])
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [jvKeyword, setJvKeyword] = useState('')
  const [jvStatus, setJvStatus] = useState('ALL')
  const [jvFrom, setJvFrom] = useState('')
  const [jvTo, setJvTo] = useState('')
  const [desc, setDesc] = useState('')
  const [lines, setLines] = useState<ManualLine[]>([
    { account_code: '1010', debit: 0, credit: 0 },
    { account_code: '4010', debit: 0, credit: 0 },
  ])
  const [printDoc, setPrintDoc] = useState<PrintDoc | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const docs = useQuery({
    queryKey: ['accounting-documents'],
    queryFn: () => apiGet<AccountingDocument[]>('/api/accounting/documents'),
    enabled: isAdmin,
  })

  const glAccounts = useQuery({
    queryKey: ['accounting-gl'],
    queryFn: () => apiGet<GlAccount[]>('/api/accounting/gl-accounts'),
    enabled: isAdmin,
  })

  const docDetail = useQuery({
    queryKey: ['accounting-document', selectedDocId],
    queryFn: () => apiGet<AccountingDetail>(`/api/accounting/documents/${selectedDocId}`),
    enabled: isAdmin && selectedDocId !== null,
  })

  const arAp = useQuery({
    queryKey: ['accounting-arap'],
    queryFn: () => apiGet<ArApResponse>('/api/accounting/ar-ap'),
    enabled: isAdmin && tab === 'arap',
  })

  const statements = useQuery({
    queryKey: ['accounting-statements'],
    queryFn: () => apiGet<StatementsResponse>('/api/accounting/statements'),
    enabled: isAdmin && tab === 'statements',
  })

  const mfgCost = useQuery({
    queryKey: ['accounting-mfg-cost'],
    queryFn: () => apiGet<MfgCostRow[]>('/api/accounting/mfg-cost'),
    enabled: isAdmin && tab === 'cost',
  })

  const closing = useQuery({
    queryKey: ['accounting-closing'],
    queryFn: () => apiGet<ClosingStep[]>('/api/accounting/closing?period=2026-11'),
    enabled: isAdmin && tab === 'closing',
  })

  const createMutation = useMutation({
    mutationFn: () => apiPost<{ doc_id: number }>('/api/accounting/documents', { description: desc, lines }),
    onSuccess: (res) => {
      setCreating(false)
      setDesc('')
      setLines([
        { account_code: '1010', debit: 0, credit: 0 },
        { account_code: '4010', debit: 0, credit: 0 },
      ])
      setNotice(`수동 전표 #${res.doc_id} 전기 완료`)
      qc.invalidateQueries({ queryKey: ['accounting-documents'] })
    },
    onError: (e: Error) => setNotice(e.message),
  })

  const collectAr = useMutation({
    mutationFn: (arId: number) => apiPost(`/api/accounting/ar/${arId}/collect`, {}),
    onSuccess: () => {
      setNotice('매출채권 수금 및 자동 전표 생성 완료')
      qc.invalidateQueries({ queryKey: ['accounting-arap'] })
      qc.invalidateQueries({ queryKey: ['accounting-documents'] })
    },
  })

  const payAp = useMutation({
    mutationFn: (apId: number) => apiPost(`/api/accounting/ap/${apId}/pay`, {}),
    onSuccess: () => {
      setNotice('매입채무 지급 및 자동 전표 생성 완료')
      qc.invalidateQueries({ queryKey: ['accounting-arap'] })
      qc.invalidateQueries({ queryKey: ['accounting-documents'] })
    },
  })

  const toggleStep = useMutation({
    mutationFn: (stepId: number) => apiPost(`/api/accounting/closing/${stepId}/toggle`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['accounting-closing'] }),
  })

  const reverseMutation = useMutation({
    mutationFn: (doc: AccountingDetail) => {
      const reversedLines = (doc.lines ?? []).map((l) => ({
        account_code: l.account_code ?? '',
        debit: Number(l.credit || 0),
        credit: Number(l.debit || 0),
      }))
      return apiPost<{ doc_id: number }>('/api/accounting/documents', {
        description: `[역분개] JV-${doc.doc_id} ${doc.description ?? ''}`.trim(),
        lines: reversedLines,
      })
    },
    onSuccess: (res) => {
      setNotice(`역분개 전표 #${res.doc_id} 전기 완료`)
      qc.invalidateQueries({ queryKey: ['accounting-documents'] })
    },
    onError: (e: Error) => setNotice(e.message),
  })

  const filteredDocs = (docs.data ?? []).filter((d) => {
    const q = jvKeyword.trim().toLowerCase()
    if (q && !`jv-${d.doc_id} ${d.doc_type} ${d.description ?? ''}`.toLowerCase().includes(q)) return false
    if (jvStatus !== 'ALL' && d.status !== jvStatus) return false
    if (jvFrom && d.posting_date < jvFrom) return false
    if (jvTo && d.posting_date > jvTo) return false
    return true
  })

  const totalDebit = lines.reduce((s, l) => s + Number(l.debit || 0), 0)
  const totalCredit = lines.reduce((s, l) => s + Number(l.credit || 0), 0)
  const balanced = totalDebit > 0 && Math.round(totalDebit * 100) === Math.round(totalCredit * 100)

  const handlePrintVoucher = (d: AccountingDetail) => {
    const rows = (d.lines ?? []).map((l, idx) => ({
      no: idx + 1,
      account: `${l.account_code ?? ''} ${l.account_name ?? ''}`.trim(),
      debit: Number(l.debit || 0).toLocaleString(),
      credit: Number(l.credit || 0).toLocaleString(),
    }))
    const drSum = (d.lines ?? []).reduce((s, l) => s + Number(l.debit || 0), 0)
    const crSum = (d.lines ?? []).reduce((s, l) => s + Number(l.credit || 0), 0)
    setPrintDoc({
      title: '회계 전표',
      docNo: `JV-${d.doc_id}`,
      issuedAt: d.posting_date,
      meta: [
        { label: '전표유형', value: d.doc_type },
        { label: '상태', value: d.status },
        { label: '적요', value: d.description || '-' },
      ],
      columns: [
        { key: 'no', label: 'No', align: 'center' },
        { key: 'account', label: '계정과목' },
        { key: 'debit', label: '차변(원)', align: 'right' },
        { key: 'credit', label: '대변(원)', align: 'right' },
      ],
      rows,
      totals: [
        { label: '차변 합계', value: `${drSum.toLocaleString()} 원` },
        { label: '대변 합계', value: `${crSum.toLocaleString()} 원` },
      ],
      signatures: ['담당', '팀장', '임원'],
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-text-primary">재무·관리회계 (FI/CO)</h1>
          <Badge variant="info">관리자 전용</Badge>
        </div>
        {notice && <span className="text-xs px-2.5 py-1 rounded bg-brand-soft text-brand font-medium">{notice}</span>}
      </div>

      {!isAdmin ? (
        <Card>
          <p className="text-sm text-text-secondary">회계 전표·원가·결산 정보는 재무 민감정보라 관리자만 조회할 수 있습니다.</p>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5 border-b border-border-default pb-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === t.key
                    ? 'bg-brand text-white'
                    : 'bg-card border border-border-default text-text-secondary hover:text-text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'journals' && (
            <div className="space-y-4">
              <div className="flex justify-end gap-2">
                <Button size="sm" onClick={() => setCreating((v) => !v)}>
                  {creating ? '작성 닫기' : '+ 수동 전표 입력'}
                </Button>
              </div>

              <ListFilterBar
                keyword={jvKeyword}
                onKeywordChange={setJvKeyword}
                keywordPlaceholder="전표번호·유형·적요 검색..."
                status={jvStatus}
                onStatusChange={setJvStatus}
                statusOptions={[{ value: 'POSTED', label: '전기(POSTED)' }, { value: 'DRAFT', label: '임시(DRAFT)' }]}
                dateFrom={jvFrom}
                dateTo={jvTo}
                onDateFromChange={setJvFrom}
                onDateToChange={setJvTo}
                onReset={() => { setJvKeyword(''); setJvStatus('ALL'); setJvFrom(''); setJvTo('') }}
                onExportCsv={() =>
                  downloadCsv(
                    '회계전표목록.csv',
                    ['전표#', '유형', '전기일', '적요', '상태'],
                    filteredDocs.map((d) => [`JV-${d.doc_id}`, d.doc_type, d.posting_date, d.description, d.status]),
                  )
                }
              />

              {creating && (
                <Card className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">수동 분개 전표 입력 (차대평형 검증)</h2>
                    <span className={`text-xs font-semibold ${balanced ? 'text-success' : 'text-danger'}`}>
                      차변 {totalDebit.toLocaleString()} / 대변 {totalCredit.toLocaleString()} {balanced ? '· 평형 일치' : '· 불일치'}
                    </span>
                  </div>
                  <Input
                    placeholder="적요 입력 (예: 사무실 임차료 지급)"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                  />
                  <div className="space-y-2">
                    {lines.map((line, i) => (
                      <div key={i} className="grid grid-cols-12 gap-2 items-center">
                        <select
                          className="col-span-5 h-9 rounded border border-border-default bg-card px-2 text-xs"
                          value={line.account_code}
                          onChange={(e) =>
                            setLines((prev) => prev.map((x, j) => (j === i ? { ...x, account_code: e.target.value } : x)))
                          }
                        >
                          {(glAccounts.data ?? []).map((g) => (
                            <option key={g.code} value={g.code}>
                              {g.code} · {g.name}
                            </option>
                          ))}
                        </select>
                        <Input
                          type="number"
                          className="col-span-3"
                          placeholder="차변"
                          value={line.debit}
                          onChange={(e) =>
                            setLines((prev) => prev.map((x, j) => (j === i ? { ...x, debit: Number(e.target.value) } : x)))
                          }
                        />
                        <Input
                          type="number"
                          className="col-span-3"
                          placeholder="대변"
                          value={line.credit}
                          onChange={(e) =>
                            setLines((prev) => prev.map((x, j) => (j === i ? { ...x, credit: Number(e.target.value) } : x)))
                          }
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          className="col-span-1"
                          onClick={() => lines.length > 2 && setLines((prev) => prev.filter((_, j) => j !== i))}
                        >
                          -
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLines((prev) => [...prev, { account_code: '1010', debit: 0, credit: 0 }])}
                    >
                      + 분개 행 추가
                    </Button>
                    <Button
                      size="sm"
                      disabled={!balanced || !desc.trim() || createMutation.isPending}
                      onClick={() => createMutation.mutate()}
                    >
                      전표 전기
                    </Button>
                  </div>
                </Card>
              )}

              <div className="grid lg:grid-cols-3 gap-4">
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>전표 목록 ({filteredDocs.length}건)</CardTitle>
                  </CardHeader>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>전표#</TableHead>
                        <TableHead>유형</TableHead>
                        <TableHead>일자</TableHead>
                        <TableHead>적요</TableHead>
                        <TableHead>상태</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredDocs.map((d) => (
                        <TableRow
                          key={d.doc_id}
                          className="cursor-pointer hover:bg-brand-soft/40"
                          onClick={() => setSelectedDocId(d.doc_id)}
                        >
                          <TableCell className="font-mono">JV-{d.doc_id}</TableCell>
                          <TableCell>{d.doc_type}</TableCell>
                          <TableCell>{d.posting_date}</TableCell>
                          <TableCell>{d.description}</TableCell>
                          <TableCell>
                            <StatusBadge status={d.status} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>

                <Card className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      {docDetail.data ? `분개 상세 (JV-${docDetail.data.doc_id})` : '전표 상세'}
                    </h3>
                    {docDetail.data && (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reverseMutation.isPending}
                          onClick={() => reverseMutation.mutate(docDetail.data!)}
                        >
                          역분개
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handlePrintVoucher(docDetail.data!)}>
                          인쇄 / PDF
                        </Button>
                      </div>
                    )}
                  </div>
                  {!docDetail.data ? (
                    <p className="text-xs text-text-secondary">좌측 목록에서 전표를 선택하면 차변/대변 분개와 인쇄 서식을 확인할 수 있습니다.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>계정</TableHead>
                          <TableHead className="text-right">차변</TableHead>
                          <TableHead className="text-right">대변</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(docDetail.data.lines ?? []).map((l) => (
                          <TableRow key={l.line_id}>
                            <TableCell className="text-xs">{l.account_name || l.account_code}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{Number(l.debit).toLocaleString()}</TableCell>
                            <TableCell className="text-right font-mono text-xs">{Number(l.credit).toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Card>
              </div>
            </div>
          )}

          {tab === 'arap' && (
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>매출채권 (AR)</CardTitle>
                </CardHeader>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>AR#</TableHead>
                      <TableHead>고객</TableHead>
                      <TableHead className="text-right">금액</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(arAp.data?.ar ?? []).map((a) => (
                      <TableRow key={a.ar_id}>
                        <TableCell className="font-mono">AR-{a.ar_id}</TableCell>
                        <TableCell>{a.customer_name || '-'}</TableCell>
                        <TableCell className="text-right font-mono">{Number(a.amount).toLocaleString()}</TableCell>
                        <TableCell>
                          <StatusBadge status={a.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {a.status !== 'PAID' && (
                            <Button size="sm" variant="outline" onClick={() => collectAr.mutate(a.ar_id)}>
                              수금확정
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>매입채무 (AP)</CardTitle>
                </CardHeader>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>AP#</TableHead>
                      <TableHead>공급사</TableHead>
                      <TableHead className="text-right">금액</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(arAp.data?.ap ?? []).map((p) => (
                      <TableRow key={p.ap_id}>
                        <TableCell className="font-mono">AP-{p.ap_id}</TableCell>
                        <TableCell>{p.vendor_name || '-'}</TableCell>
                        <TableCell className="text-right font-mono">{Number(p.amount).toLocaleString()}</TableCell>
                        <TableCell>
                          <StatusBadge status={p.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {p.status !== 'PAID' && (
                            <Button size="sm" variant="outline" onClick={() => payAp.mutate(p.ap_id)}>
                              지급확정
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </div>
          )}

          {tab === 'statements' && statements.data && (
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>손익계산서 (P&amp;L)</CardTitle>
                  <Badge variant="success">영업이익률 {statements.data.operating_margin_pct}%</Badge>
                </CardHeader>
                <Table>
                  <TableBody>
                    {statements.data.pl.map((r) => (
                      <TableRow key={r.label} className={r.highlight ? 'bg-brand-soft/50 font-semibold' : ''}>
                        <TableCell>{r.label}</TableCell>
                        <TableCell className="text-right font-mono">{Number(r.value).toLocaleString()} 원</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>재무상태 요약 (BS)</CardTitle>
                </CardHeader>
                <Table>
                  <TableBody>
                    {statements.data.bs.map((r) => (
                      <TableRow key={r.label} className={r.highlight ? 'bg-brand-soft/50 font-semibold' : ''}>
                        <TableCell>{r.label}</TableCell>
                        <TableCell className="text-right font-mono">{Number(r.value).toLocaleString()} 원</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </div>
          )}

          {tab === 'cost' && (
            <Card>
              <CardHeader>
                <CardTitle>품목별 제조원가 분석 (표준 vs 실적 수율 반영)</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>품목</TableHead>
                    <TableHead className="text-right">재료비</TableHead>
                    <TableHead className="text-right">노무비</TableHead>
                    <TableHead className="text-right">간접비</TableHead>
                    <TableHead className="text-right">표준원가</TableHead>
                    <TableHead className="text-right">실제원가</TableHead>
                    <TableHead className="text-right">원가차이</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(mfgCost.data ?? []).map((r) => (
                    <TableRow key={r.material_id}>
                      <TableCell>
                        <span className="font-mono text-xs mr-1">{r.code}</span>
                        {r.name}
                      </TableCell>
                      <TableCell className="text-right font-mono">{r.material_cost.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">{r.labor_cost.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">{r.overhead_cost.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono font-semibold">{r.std_cost.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-mono">
                        {r.actual_cost !== null ? r.actual_cost.toLocaleString() : '-'}
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono font-semibold ${
                          r.variance && r.variance > 0 ? 'text-danger' : 'text-success'
                        }`}
                      >
                        {r.variance !== null ? `${r.variance > 0 ? '+' : ''}${r.variance.toLocaleString()}` : '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}

          {tab === 'closing' && (
            <Card>
              <CardHeader>
                <CardTitle>월말 결산 5단계 체크리스트 (2026-11)</CardTitle>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>단계</TableHead>
                    <TableHead>구분</TableHead>
                    <TableHead>업무 내용</TableHead>
                    <TableHead>담당자</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(closing.data ?? []).map((s) => (
                    <TableRow key={s.step_id}>
                      <TableCell className="font-mono">STEP {s.step_no}</TableCell>
                      <TableCell>{s.category}</TableCell>
                      <TableCell>{s.step_name}</TableCell>
                      <TableCell>{s.handled_by}</TableCell>
                      <TableCell>
                        <StatusBadge status={s.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => toggleStep.mutate(s.step_id)}>
                          {s.status === 'DONE' ? '재오픈' : '마감완료'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </>
      )}

      <PrintableDocument doc={printDoc} onDone={() => setPrintDoc(null)} />
    </div>
  )
}
