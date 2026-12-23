import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Sheet from '../ui/Sheet'
import { toast } from '../../store/toastStore'
import { hhmm } from '../../lib/date'
import { memberApi } from '../../api/members'
import { partApi } from '../../api/parts'
import { shiftApi, SHIFT_QUERY_KEYS } from '../../api/shifts'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

const chip = (on: boolean) =>
  [
    'rounded-lg border px-2.5 py-1 text-xs',
    on ? 'border-primary bg-primary text-white' : 'border-border text-content-muted hover:text-content',
  ].join(' ')

interface Props {
  storeId: number
  dates: string[]
  isOwner: boolean
  storeName?: string // 내 일정처럼 여러 매장을 다룰 때 어느 매장인지 제목에 표시
  onClose: () => void
  onCreated: () => void
}

// 달력에서 고른 날짜들에 예정 근무를 한 번에 만든다 (날짜 수 x 근무자 수)
//  - 파트를 고르면 시간이 채워지고, 직접 고칠 수도 있음
//  - 사장은 근무자를 여러 명 고를 수 있고, 근무자는 본인 근무만 만든다
export default function BulkShiftSheet({ storeId, dates, isOwner, storeName, onClose, onCreated }: Props) {
  const qc = useQueryClient()
  const [partId, setPartId] = useState<number | null>(null)
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [employeeIds, setEmployeeIds] = useState<number[]>([])

  const { data: parts = [] } = useQuery({
    queryKey: ['parts', storeId],
    queryFn: () => partApi.list(storeId),
  })
  const { data: members = [] } = useQuery({
    queryKey: ['members', storeId],
    queryFn: () => memberApi.list(storeId),
    enabled: isOwner,
  })

  const createM = useMutation({
    mutationFn: () =>
      shiftApi.bulk(storeId, {
        dates,
        employeeIds: isOwner ? employeeIds : undefined,
        partId,
        startTime: start,
        endTime: end,
      }),
    onSuccess: (r) => {
      SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      toast(
        r.skippedCount > 0
          ? `근무 ${r.createdCount}건을 추가했습니다. (이미 있거나 재직 기간 밖인 ${r.skippedCount}건 제외)`
          : `근무 ${r.createdCount}건을 추가했습니다.`,
        'success',
      )
      onCreated()
    },
  })

  const toggleEmp = (id: number) =>
    setEmployeeIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))

  const count = dates.length * (isOwner ? employeeIds.length : 1)
  const canSave = start !== '' && end !== '' && start !== end && count > 0 && !createM.isPending

  return (
    <Sheet title={`${storeName ? `${storeName} · ` : ''}${dates.length}일에 근무 추가`} onClose={onClose}>
      <div className="space-y-4">
        <div>
          <p className="mb-1 text-sm text-content-muted">시간</p>
          {parts.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {parts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPartId(p.id)
                    setStart(hhmm(p.startTime))
                    setEnd(hhmm(p.endTime))
                  }}
                  className={chip(partId === p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass} />
          </div>
          <p className="mt-1 text-xs text-content-subtle">종료가 시작보다 이르면 다음 날 끝나는 근무로 계산합니다.</p>
        </div>

        {isOwner && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-sm text-content-muted">근무자</p>
              <button
                type="button"
                onClick={() =>
                  setEmployeeIds(employeeIds.length === members.length ? [] : members.map((m) => m.employeeId))
                }
                className="text-xs text-content-subtle hover:text-content"
              >
                {employeeIds.length === members.length ? '전체 해제' : '전체 선택'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <button key={m.employeeId} type="button" onClick={() => toggleEmp(m.employeeId)} className={chip(employeeIds.includes(m.employeeId))}>
                  {m.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => createM.mutate()}
          disabled={!canSave}
          className="w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          {count > 0 ? `근무 ${count}건 추가` : '근무 추가'}
        </button>
      </div>
    </Sheet>
  )
}
