import { MesReview } from './MesReview'
import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Factory, Boxes } from 'lucide-react'
import { apiGet, ApiError } from '@/lib/api'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/StatusBadge'
import type { IntegrationEvent } from '@/lib/types'

const SOURCE_ICON: Record<string, ReactNode> = {
  MES: <Factory size={14} className="text-role-production" />,
  WMS: <Boxes size={14} className="text-brand" />,
}

interface MesCompletion {
  event_id: string
  mes_work_order_id: string
  erp_order_no: string
  payload_json: string
  review_status: string
  received_at: string
}

const REVIEW_LABEL: Record<string, string> = {
  PENDING_RECONCILIATION: '대사 대기',
  ROUTING_EVIDENCE_MISSING: '공정 증거 없음 · 대사 보류',
  ROUTING_CODE_UNMAPPED: 'ERP 공정 코드 미매핑',
  ERP_ORDER_UNMAPPED: 'ERP 오더 미매핑',
  ITEM_UOM_MISMATCH: '품목·단위 불일치',
  OUTPUT_UNVERIFIED: '최종 공정 미확인',
  PERIOD_CLOSED: '생산마감 기간',
  ERP_ORDER_CLOSED: 'ERP 종료 오더',
  QUANTITY_REVIEW: '수량 검토 필요',
}

function completionPayload(row: MesCompletion): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(row.payload_json)
    if (parsed && typeof parsed === 'object' && 'data' in parsed && parsed.data && typeof parsed.data === 'object') {
      return parsed.data as Record<string, unknown>
    }
  } catch { /* Original receipt remains visible for reconciliation. */ }
  return {}
}
function shown(value: unknown): string { return typeof value === 'string' ? value : '-' }

export default function IntegrationsPage() {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const events = useQuery({
    queryKey: ['integration-events'],
    queryFn: () => apiGet<IntegrationEvent[]>('/api/integrations/events'),
  })

  const completions = useQuery({
    queryKey: ['mes-completions'],
    queryFn: () => apiGet<MesCompletion[]>('/api/integrations/mes/completions'),
    retry: false,
  })

  function toggle(eventId: number) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(eventId)) next.delete(eventId)
      else next.add(eventId)
      return next
    })
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-text-primary">연동 로그</h1>
      <p className="text-xs text-text-secondary">
        MES 완료실적 수신함과 기존 MES/WMS 이벤트 로그를 구분하여 표시합니다.
        완료실적 수신은 재고 전표 처리나 ERP 생산오더 완료를 뜻하지 않습니다.
      </p>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>MES 완료실적 대사</CardTitle>
            <Button type="button" size="sm" variant="outline" onClick={() => void completions.refetch()} disabled={completions.isFetching}>새로고침</Button>
          </div>
          <p className="text-xs text-text-secondary">수신 원문 보존 · 생산담당 제출 후 관리자 검토 · 재고/LOT/전표 미반영</p>
        </CardHeader>
        {completions.isPending ? <p className="p-4 text-sm">완료실적을 불러오는 중입니다.</p>
          : completions.isError ? <p className="p-4 text-sm" role="alert">
              {completions.error instanceof ApiError && completions.error.status === 403
                ? '생산담당 또는 관리자만 완료실적을 조회할 수 있습니다.'
                : 'MES 완료실적을 불러오지 못했습니다. 새로고침해 주세요.'}
            </p>
          : !completions.data?.length ? <p className="p-4 text-sm">수신된 MES 완료실적이 없습니다.</p>
          : <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>ERP 오더</TableHead><TableHead>MES 작업지시</TableHead>
                <TableHead>품목 / 단위</TableHead><TableHead>MES 최종 공정 / 순서</TableHead><TableHead>계획 / 양품 / 불량</TableHead>
                <TableHead>LOT</TableHead><TableHead>업무일</TableHead><TableHead>수신 시 대사 상태</TableHead>
                <TableHead>수신시각</TableHead><TableHead>대사 이력 / 처리</TableHead>
              </TableRow></TableHeader>
              <TableBody>{completions.data.map(row => {
                const data = completionPayload(row)
                return <TableRow key={row.event_id}>
                  <TableCell>{row.erp_order_no}</TableCell>
                  <TableCell>{shown(data.workOrderNo)}</TableCell>
                  <TableCell>{shown(data.itemCode)} / {shown(data.unit)}</TableCell>
                  <TableCell>{typeof data.finalOperationCode === 'string' && typeof data.finalOperationSequence === 'number' ? data.finalOperationCode + ' / ' + data.finalOperationSequence : '공정 증거 없음'}</TableCell>
                  <TableCell>{shown(data.plannedQty)} / {shown(data.goodQty)} / {shown(data.defectQty)}</TableCell>
                  <TableCell>{shown(data.lotNo)}</TableCell>
                  <TableCell>{shown(data.businessDate)}</TableCell>
                  <TableCell>{REVIEW_LABEL[row.review_status] ?? row.review_status}</TableCell>
                  <TableCell>{row.received_at}</TableCell><TableCell><MesReview id={row.event_id} /></TableCell>
                </TableRow>
              })}</TableBody>
            </Table>
          </div>}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>기존 이벤트 로그</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>시스템</TableHead>
              <TableHead>이벤트</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>페이로드</TableHead>
              <TableHead>수신시각</TableHead><TableHead>대사 이력 / 처리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(events.data ?? []).map((e) => (
              <TableRow key={e.event_id}>
                <TableCell>{e.event_id}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-1">
                    {SOURCE_ICON[e.source_system]}
                    {e.source_system}
                  </span>
                </TableCell>
                <TableCell>{e.event_type}</TableCell>
                <TableCell>
                  <StatusBadge status={e.status} />
                </TableCell>
                <TableCell className="max-w-xs">
                  {expanded.has(e.event_id) ? (
                    <pre className="whitespace-pre-wrap break-all text-xs text-text-secondary">{e.payload_json}</pre>
                  ) : (
                    <Button type="button" size="sm" variant="ghost" onClick={() => toggle(e.event_id)}>
                      보기
                    </Button>
                  )}
                </TableCell>
                <TableCell>{e.received_at}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
