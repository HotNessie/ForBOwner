import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Dropdown from '../ui/Dropdown'
import { confirmDialog } from '../../store/confirmStore'
import { hhmm, toISODate } from '../../lib/date'
import { memberApi } from '../../api/members'
import { partApi } from '../../api/parts'
import { shiftApi, SHIFT_QUERY_KEYS, timeOf, type Shift, type ShiftInput } from '../../api/shifts'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

interface Props {
  storeId: number
  date: string
  shift?: Shift // 없으면 새 근무
  fillPlanned?: boolean // 실제 기록이 없으면 출근·퇴근 칸을 예정 시각으로 미리 채움 (출퇴근 버튼에서 넘어올 때)
  isOwner: boolean
  myEmployeeId?: number
  onDone: () => void
}

// 근무 한 건 입력·수정: 예정(파트로 빠르게 채움) + 실제(오늘까지만)
//  - 예정을 비우고 출근만 넣으면 예정 없는 추가 근무
//  - 사장은 근무자를 고르거나 바꿀 수 있음 (바꾸면 대타 처리)
export default function ShiftForm({ storeId, date, shift, fillPlanned, isOwner, myEmployeeId, onDone }: Props) {
  const qc = useQueryClient()
  const showActual = date <= toISODate(new Date())
  const fill = fillPlanned && shift && !shift.clockIn && shift.plannedStart && shift.plannedEnd

  const [form, setForm] = useState(() => ({
    employeeId: shift?.employeeId ?? (isOwner ? null : myEmployeeId ?? null),
    partId: shift?.partId ?? null,
    plannedStart: shift?.plannedStart ? timeOf(shift.plannedStart) : '',
    plannedEnd: shift?.plannedEnd ? timeOf(shift.plannedEnd) : '',
    clockIn: fill ? timeOf(shift.plannedStart!) : shift?.clockIn ? timeOf(shift.clockIn) : '',
    clockOut: fill ? timeOf(shift.plannedEnd!) : shift?.clockOut ? timeOf(shift.clockOut) : '',
    breakMinutes: String(shift?.breakMinutes ?? 0),
    memo: shift?.memo ?? '',
    extra: shift?.type === 'EXTRA',
  }))
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const { data: parts = [] } = useQuery({
    queryKey: ['parts', storeId],
    queryFn: () => partApi.list(storeId),
  })
  const { data: members = [] } = useQuery({
    queryKey: ['members', storeId],
    queryFn: () => memberApi.list(storeId),
    enabled: isOwner,
  })

  const refresh = () => SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))

  const saveM = useMutation({
    mutationFn: () => {
      const body: ShiftInput = {
        employeeId: isOwner ? form.employeeId ?? undefined : undefined,
        workDate: date,
        partId: form.partId,
        plannedStart: form.plannedStart || null,
        plannedEnd: form.plannedEnd || null,
        clockIn: form.clockIn || null,
        clockOut: form.clockIn ? form.clockOut || null : null,
        breakMinutes: Number(form.breakMinutes) || 0,
        memo: form.memo.trim() || undefined,
        // 휴무 근무는 구분을 그대로 둔다 (휴무 취소는 목록의 버튼으로)
        type: shift?.type === 'OFF' ? undefined : form.extra ? 'EXTRA' : 'REGULAR',
      }
      return shift ? shiftApi.update(storeId, shift.id, body) : shiftApi.create(storeId, body)
    },
    onSuccess: () => {
      refresh()
      onDone()
    },
  })

  const removeM = useMutation({
    mutationFn: () => shiftApi.remove(storeId, shift!.id),
    onSuccess: () => {
      refresh()
      onDone()
    },
  })

  const hasPlan = form.plannedStart !== '' && form.plannedEnd !== ''
  const halfPlan = (form.plannedStart === '') !== (form.plannedEnd === '')
  const canSave =
    (hasPlan || form.clockIn !== '') && !halfPlan && (!isOwner || form.employeeId != null) && !saveM.isPending

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-content">
        {shift ? `${shift.employeeName} 근무 수정` : '근무 추가'} · {date}
      </p>

      {isOwner && (
        <div>
          <p className="mb-1 text-sm text-content-muted">근무자{shift && ' (바꾸면 대타 처리)'}</p>
          <Dropdown
            value={form.employeeId}
            options={members.map((m) => ({ value: m.employeeId, label: m.name }))}
            onChange={(v) => set({ employeeId: Number(v) })}
            placeholder="근무자 선택"
          />
        </div>
      )}

      {/* 예정: 파트를 고르면 시간이 채워지고, 직접 고칠 수도 있음 */}
      <div>
        <p className="mb-1 text-sm text-content-muted">예정</p>
        {parts.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {parts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => set({ partId: p.id, plannedStart: hhmm(p.startTime), plannedEnd: hhmm(p.endTime) })}
                className={[
                  'rounded-lg border px-2.5 py-1 text-xs',
                  form.partId === p.id
                    ? 'border-primary bg-primary text-white'
                    : 'border-border text-content-muted hover:text-content',
                ].join(' ')}
              >
                {p.name}
              </button>
            ))}
            {form.partId != null && (
              <button
                type="button"
                onClick={() => set({ partId: null })}
                className="rounded-lg border border-border px-2.5 py-1 text-xs text-content-subtle hover:text-content"
              >
                파트 없음
              </button>
            )}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="time"
            value={form.plannedStart}
            onChange={(e) => set({ plannedStart: e.target.value })}
            className={inputClass}
            aria-label="예정 시작"
          />
          <input
            type="time"
            value={form.plannedEnd}
            onChange={(e) => set({ plannedEnd: e.target.value })}
            className={inputClass}
            aria-label="예정 종료"
          />
        </div>
      </div>

      {/* 실제: 오늘까지만 */}
      {showActual && (
        <div>
          <p className="mb-1 text-sm text-content-muted">실제 출근 / 퇴근</p>
          <div className="flex gap-2">
            <input
              type="time"
              value={form.clockIn}
              onChange={(e) => set({ clockIn: e.target.value })}
              className={inputClass}
              aria-label="출근"
            />
            <input
              type="time"
              value={form.clockOut}
              onChange={(e) => set({ clockOut: e.target.value })}
              className={inputClass}
              aria-label="퇴근"
            />
          </div>
          <p className="mt-1 text-xs text-content-subtle">
            퇴근을 비우면 근무 중으로 남습니다. 종료가 시작보다 이르면 다음 날로 계산합니다.
          </p>
          <label className="mt-2 block">
            <span className="mb-1 block text-sm text-content-muted">휴게 시간 (분)</span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={form.breakMinutes}
              onChange={(e) => set({ breakMinutes: e.target.value })}
              className={inputClass}
            />
          </label>
        </div>
      )}

      <input
        value={form.memo}
        onChange={(e) => set({ memo: e.target.value })}
        placeholder="메모 (선택)"
        className={inputClass}
      />

      {shift?.type !== 'OFF' && (
        <label className="flex items-center gap-2 text-sm text-content-muted">
          <input
            type="checkbox"
            checked={form.extra || !hasPlan}
            disabled={!hasPlan}
            onChange={(e) => set({ extra: e.target.checked })}
            className="accent-primary"
          />
          추가 근무 {!hasPlan && '(예정이 없으면 자동으로 추가 근무)'}
        </label>
      )}

      <div className="flex gap-2">
        {shift && (
          <button
            onClick={async () => {
              const ok = await confirmDialog({
                message: `${shift.employeeName}님의 ${shift.workDate} 근무를 삭제할까요?`,
                confirmText: '삭제',
                danger: true,
              })
              if (ok) removeM.mutate()
            }}
            className="rounded-lg border border-border px-3 py-2 text-sm text-content-muted hover:text-danger"
          >
            삭제
          </button>
        )}
        <button
          onClick={onDone}
          className="flex-1 rounded-lg border border-border py-2 text-sm text-content-muted hover:text-content"
        >
          취소
        </button>
        <button
          onClick={() => saveM.mutate()}
          disabled={!canSave}
          className="flex-1 rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          저장
        </button>
      </div>
    </div>
  )
}
