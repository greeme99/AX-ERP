import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet, apiPost } from '@/lib/api'
import { Button } from '@/components/ui/button'

const path = '/api/integrations/mes/review'
const labels = { SUBMITTED: '검토 제출', REJECTED: '반려', APPROVED: '대사 승인(전표 미반영)' }
type Action = keyof typeof labels
type Mapping = { work_order_id: number, routing_step: string, plant: string, plant_id: number, warehouse: string, warehouse_id: number }
type Entry = { revision: number, state: Action, mapping: Mapping, actor: number, reason: string, recorded_at: string }
type Detail = { options: Mapping[], history: Entry[], submit: boolean, decide: boolean }

function mappingKey(m: Mapping) { return `${m.work_order_id}:${m.warehouse_id}` }

function describe(m: Mapping) {
  return `WO #${m.work_order_id} · ${m.routing_step} · ${m.plant} #${m.plant_id} · ${m.warehouse} #${m.warehouse_id}`
}

export function MesReview({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const query = useQuery({
    queryKey: ['mes-review', id],
    queryFn: () => apiGet<Detail>(path + '?event_id=' + encodeURIComponent(id)),
    enabled: open, retry: false, refetchOnWindowFocus: false,
  })
  const data = query.data
  return <div className="space-y-2">
    <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>{open ? '닫기' : '대사 검토'}</Button>
    {open && <>
      <Button size="sm" variant="outline" onClick={() => void query.refetch()}>검토 갱신</Button>
      {query.isError ? <p role="alert">조회 실패 · 검토 갱신 필요</p>
        : query.isFetching || !data ? '조회 중'
        : <ReviewForm key={data.history.length} id={id} data={data} refresh={() => void query.refetch()} />}
    </>}
  </div>
}

function ReviewForm({ id, data, refresh }: { id: string, data: Detail, refresh: () => void }) {
  const [choice, setChoice] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const last = data.history[data.history.length - 1]
  const submit = data.submit && (!last || last.state === 'REJECTED')
  const decide = data.decide && last?.state === 'SUBMITTED'
  async function save(action: Action) {
    setBusy(true)
    try {
      await apiPost(path, { event_id: id, revision: data.history.length, action, reason,
        mapping: submit ? data.options.find(m => mappingKey(m) === choice) : undefined })
      refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장 실패')
    } finally { setBusy(false) }
  }
  function button(a: Action) {
    return <Button size="sm" disabled={busy || !reason.trim() || (submit && !data.options.some(m => mappingKey(m) === choice))}
      onClick={() => void save(a)}>{labels[a]}</Button>
  }
  return <div className="min-w-72 space-y-2 whitespace-normal break-words">
    {data.history.map(h => <p key={h.revision}>v{h.revision} {labels[h.state]} · 사용자 #{h.actor} · {h.recorded_at}
      <br />{describe(h.mapping)}<br />{h.reason}</p>)}
    {!last && '미제출'}
    {!data.options.length && last?.state !== 'APPROVED' && <p>매핑 불가 · 오더, 공정, 수량, 공장, 창고, LOT 및 마감 확인</p>}
    {submit && !!data.options.length && <select aria-label="매핑 선택" value={choice} onChange={e => setChoice(e.target.value)}>
      <option value="">매핑 선택</option>
      {data.options.map(m => <option key={mappingKey(m)} value={mappingKey(m)}>{describe(m)}</option>)}
    </select>}
    {(decide || (submit && !!data.options.length)) && <>
      <input className="border p-2" aria-label="검토 사유" placeholder="검토 사유" maxLength={200} value={reason} onChange={e => setReason(e.target.value)} />
      {submit ? button('SUBMITTED') : <>{last && data.options.some(m => mappingKey(m) === mappingKey(last.mapping)) && button('APPROVED')} {button('REJECTED')}</>}
    </>}
    {error && <p role="alert">{error}</p>}
  </div>
}
