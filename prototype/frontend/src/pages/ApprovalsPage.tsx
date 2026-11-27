// 전자결재 승인함 — 상태/문서유형 필터, KPI 요약, 원문 화면 바로가기 지원
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ExternalLink } from 'lucide-react'
import { apiGet, apiPost, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/StatusBadge'
import { KpiCard } from '@/components/KpiCard'
import { cn } from '@/lib/utils'
import type { ApprovalWorkflow } from '@/lib/types'

const STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const
const DOC_LINK: Record<string, { label: string; to: string }> = {
  PR: { label: '구매요청(PR)', to: '/procurement?tab=orders' },
  PO: { label: '구매발주(PO)', to: '/procurement?tab=orders' },
  QUOTATION: { label: '영업견적', to: '/sales?tab=quotations' },
  SALES_RETURN: { label: '영업반품', to: '/sales?tab=returns' },
}

export default function ApprovalsPage() {
  const { hasRole } = useAuth()
  const canDecide = hasRole('관리자')
  const qc = useQueryClient()
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL')
  const [docTypeFilter, setDocTypeFilter] = useState<string>('ALL')

  const approvals = useQuery({
    queryKey: ['approvals'],
    queryFn: () => apiGet<ApprovalWorkflow[]>('/api/approvals'),
  })

  const decide = useMutation({
    mutationFn: ({ workflowId, status }: { workflowId: number; status: 'APPROVED' | 'REJECTED' }) =>
      apiPost(`/api/approvals/${workflowId}/decision`, { status }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['approvals'] })
      setMsg(vars.status === 'APPROVED' ? '승인 처리되었습니다.' : '반려 처리되었습니다.')
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : '처리 실패'),
  })

  const rows = approvals.data ?? []
  const pendingCount = rows.filter((r) => r.status === 'PENDING').length
  const approvedCount = rows.filter((r) => r.status === 'APPROVED').length
  const rejectedCount = rows.filter((r) => r.status === 'REJECTED').length
  const docTypes = Array.from(new Set(rows.map((r) => r.doc_type)))

  const filtered = rows.filter(
    (r) =>
      (statusFilter === 'ALL' || r.status === statusFilter) &&
      (docTypeFilter === 'ALL' || r.doc_type === docTypeFilter),
  )

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-text-primary">승인함</h1>
      {error && <p className="text-xs text-danger">{error}</p>}
      {msg && <p className="text-xs text-success">{msg}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="결재 대기" value={pendingCount} tone="warning" />
        <KpiCard label="승인 완료" value={approvedCount} tone="success" />
        <KpiCard label="반려" value={rejectedCount} tone="danger" />
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>결재 워크플로 목록 ({filtered.length}건)</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'rounded-control px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-brand-soft',
                    statusFilter === st && 'bg-brand-soft text-brand',
                  )}
                >
                  {st === 'ALL' ? '전체' : st === 'PENDING' ? '대기' : st === 'APPROVED' ? '승인' : '반려'}
                </button>
              ))}
            </div>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="rounded-control border border-border-default bg-card px-2 py-1 text-xs text-text-primary"
            >
              <option value="ALL">모든 문서유형</option>
              {docTypes.map((dt) => (
                <option key={dt} value={dt}>{DOC_LINK[dt]?.label ?? dt}</option>
              ))}
            </select>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>문서유형</TableHead>
              <TableHead>문서#</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>원문 이동</TableHead>
              {canDecide && <TableHead>액션</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((a) => {
              const link = DOC_LINK[a.doc_type]
              return (
                <TableRow key={a.workflow_id}>
                  <TableCell>{a.workflow_id}</TableCell>
                  <TableCell>{link?.label ?? a.doc_type}</TableCell>
                  <TableCell className="font-mono text-xs">#{a.doc_id}</TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                  <TableCell>
                    {link ? (
                      <Link to={link.to} className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
                        화면 열기 <ExternalLink size={12} />
                      </Link>
                    ) : '-'}
                  </TableCell>
                  {canDecide && (
                    <TableCell>
                      {a.status === 'PENDING' && (
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="success"
                            onClick={() => decide.mutate({ workflowId: a.workflow_id, status: 'APPROVED' })}
                          >
                            승인
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            onClick={() => decide.mutate({ workflowId: a.workflow_id, status: 'REJECTED' })}
                          >
                            반려
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
