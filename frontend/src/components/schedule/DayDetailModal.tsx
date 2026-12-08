import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { X, ChevronLeft, Repeat, ArrowLeftRight, Plus, Ban, Undo2, Pencil } from 'lucide-react'
import Dropdown from '../ui/Dropdown'
import { confirmDialog } from '../../store/confirmStore'
import { toISODate } from '../../lib/date'
import { memberApi } from '../../api/members'
import { swapApi } from '../../api/swap'
import {
  shiftApi,
  SHIFT_QUERY_KEYS,
  SOURCE_LABEL,
  fmtMinutes,
  isMissedClockOut,
  plannedLabel,
  timeOf,
  timeOnDay,
  type Shift,
} from '../../api/shifts'
import ShiftForm from './ShiftForm'

type Mode = 'view' | 'substitute' | 'exchange' | 'form'

// 열자마자 특정 근무의 수정 화면을 띄울 때 (출퇴근 버튼의 퇴근 누락·지난 예정 근무 입력)
export interface InitialEdit {
  shiftId: number
  fillPlanned: boolean
}

interface Props {
  storeId: number
  date: string
  shifts: Shift[] // 그날 근무 (휴무 포함)
  monthShifts: Shift[] // 교대 상대의 다른 날 근무를 고르기 위한 이번 달 전체 근무
  isOwner: boolean
  myEmployeeId?: number
  initialEdit?: InitialEdit
  onClose: () => void
}

// 실제 기록 한 줄: "실제 09:02~14:01 · 5시간 · 버튼 기록"
function ActualLine({ s, todayISO }: { s: Shift; todayISO: string }) {
  if (s.type === 'OFF') return null
  if (isMissedClockOut(s, todayISO)) {
    return <p className="mt-1 text-xs text-danger">{timeOf(s.clockIn!)} 출근 · 퇴근 누락</p>
  }
  if (s.clockIn && !s.clockOut) {
    return <p className="mt-1 text-xs text-success">{timeOf(s.clockIn)} 출근 · 근무 중</p>
  }
  if (!s.clockIn || !s.clockOut) return null
  return (
    <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-content-subtle">
      <span className="text-content-muted">
        실제 {timeOf(s.clockIn)}~{timeOnDay(s.clockOut, s.workDate)}
      </span>
      <span>{fmtMinutes(s.workedMinutes)}</span>
      {s.breakMinutes > 0 && <span>휴게 {s.breakMinutes}분</span>}
      {s.source && (
        <span className={s.source === 'MANUAL' ? 'text-warning' : ''}>
          {SOURCE_LABEL[s.source]}
          {s.source === 'MANUAL' && s.editedAt && ` ${s.editedAt.slice(5, 10).replace('-', '/')}`}
        </span>
      )}
      {s.memo && <span className="min-w-0 truncate">{s.memo}</span>}
    </p>
  )
}

export default function DayDetailModal({
  storeId,
  date,
  shifts,
  monthShifts,
  isOwner,
  myEmployeeId,
  initialEdit,
  onClose,
}: Props) {
  const qc = useQueryClient()
  const todayISO = toISODate(new Date())

  // 수정 대상(없으면 새 근무). initialEdit이 있으면 그 근무 수정 화면으로 시작
  const initialShift = initialEdit ? shifts.find((s) => s.id === initialEdit.shiftId) : undefined
  const [mode, setMode] = useState<Mode>(initialShift ? 'form' : 'view')
  const [editing, setEditing] = useState<Shift | undefined>(initialShift)
  const [fillPlanned, setFillPlanned] = useState(initialEdit?.fillPlanned ?? false)

  // 대타·교대: 내가 넘길 근무 + 대상자 + 메모, 교대는 맞바꿀 상대 근무
  const [subShift, setSubShift] = useState<Shift | null>(null)
  const [targetId, setTargetId] = useState<number | null>(null)
  const [message, setMessage] = useState('')
  const [exShiftId, setExShiftId] = useState<number | null>(null)

  const { data: members = [] } = useQuery({
    queryKey: ['members', storeId],
    queryFn: () => memberApi.list(storeId),
  })

  const refresh = () => {
    SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
    qc.invalidateQueries({ queryKey: ['swap'] })
  }

  const swapM = useMutation({
    mutationFn: (type: 'SUBSTITUTE' | 'EXCHANGE') =>
      swapApi.create(storeId, {
        type,
        targetEmployeeId: targetId!,
        shiftId: subShift!.id,
        targetShiftId: type === 'EXCHANGE' ? exShiftId! : undefined,
        message: message.trim() || undefined,
      }),
    onSuccess: () => {
      refresh()
      onClose()
    },
  })

  // 휴무 처리 / 휴무 취소 (사장)
  const typeM = useMutation({
    mutationFn: ({ s, off }: { s: Shift; off: boolean }) => shiftApi.changeType(storeId, s.id, off ? 'OFF' : 'REGULAR'),
    onSuccess: refresh,
  })

  const targetOptions = members
    .filter((m) => m.employeeId !== myEmployeeId)
    .map((m) => ({ value: m.employeeId, label: m.name }))

  // 교대 상대의 근무 후보: 이번 달 대상자의 근무 (휴무 제외)
  const targetShiftOptions = monthShifts
    .filter((s) => s.employeeId === targetId && s.type !== 'OFF')
    .map((s) => ({ value: s.id, label: [s.workDate, s.partName, plannedLabel(s)].filter(Boolean).join(' ') }))

  const startSwap = (s: Shift, m: 'substitute' | 'exchange') => {
    setSubShift(s)
    setTargetId(null)
    setExShiftId(null)
    setMessage('')
    setMode(m)
  }

  const openForm = (s?: Shift) => {
    setEditing(s)
    setFillPlanned(false)
    setMode('form')
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-surface p-4 sm:max-w-md sm:rounded-2xl">
        {/* 헤더 */}
        <div className="mb-3 flex items-center justify-between">
          {mode === 'view' ? (
            <h3 className="text-base font-semibold text-content">{date} 근무</h3>
          ) : (
            <button
              onClick={() => setMode('view')}
              className="inline-flex items-center gap-1 text-content-muted hover:text-content"
            >
              <ChevronLeft size={20} />
              <span className="text-sm">뒤로</span>
            </button>
          )}
          <button onClick={onClose} className="text-content-subtle hover:text-content" aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        {/* 목록 */}
        {mode === 'view' && (
          <>
            {shifts.length === 0 ? (
              <p className="text-sm text-content-muted">근무가 없습니다.</p>
            ) : (
              <ul className="space-y-1.5">
                {shifts.map((s) => {
                  const isMine = s.employeeId === myEmployeeId
                  const off = s.type === 'OFF'
                  return (
                    <li key={s.id} className="rounded-lg border border-border bg-surface-2 px-3 py-2">
                      <div className={`flex items-center gap-3 ${off ? 'opacity-50' : ''}`}>
                        <span className={`shrink-0 text-xs text-content-muted ${off ? 'line-through' : ''}`}>
                          {plannedLabel(s)}
                        </span>
                        {s.partName && <span className="shrink-0 text-sm text-content-muted">{s.partName}</span>}
                        <span className="min-w-0 flex-1 truncate text-sm text-content">
                          {s.employeeName}
                          {isMine && <span className="ml-1 text-xs text-primary">(나)</span>}
                        </span>
                        {off && <span className="shrink-0 text-xs text-danger">휴무</span>}
                        {s.type === 'EXTRA' && <span className="shrink-0 text-xs text-success">추가</span>}
                      </div>
                      <ActualLine s={s} todayISO={todayISO} />

                      {/* 액션: 내 근무면 대타·교대(오늘 이후), 사장이면 휴무 처리, 본인·사장은 수정 */}
                      {(isMine || isOwner) && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {isMine && !off && s.workDate >= todayISO && (
                            <>
                              <button
                                onClick={() => startSwap(s, 'substitute')}
                                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                              >
                                <Repeat size={13} /> 대타
                              </button>
                              <button
                                onClick={() => startSwap(s, 'exchange')}
                                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                              >
                                <ArrowLeftRight size={13} /> 교대
                              </button>
                            </>
                          )}
                          {isOwner && (
                            <button
                              onClick={async () => {
                                if (!off) {
                                  const ok = await confirmDialog({
                                    message: `${s.employeeName}님의 ${date} 근무를 휴무 처리할까요?`,
                                    confirmText: '휴무 처리',
                                    danger: true,
                                  })
                                  if (!ok) return
                                }
                                typeM.mutate({ s, off: !off })
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-danger"
                            >
                              {off ? <Undo2 size={13} /> : <Ban size={13} />} {off ? '휴무 취소' : '휴무'}
                            </button>
                          )}
                          <button
                            onClick={() => openForm(s)}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                          >
                            <Pencil size={13} /> {isMissedClockOut(s, todayISO) ? '퇴근 입력' : '수정'}
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {(isOwner || myEmployeeId != null) && (
              <button
                onClick={() => openForm()}
                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover"
              >
                <Plus size={16} /> 근무 추가
              </button>
            )}
          </>
        )}

        {/* 근무 입력·수정 */}
        {mode === 'form' && (
          <ShiftForm
            key={editing?.id ?? 'new'}
            storeId={storeId}
            date={date}
            shift={editing}
            fillPlanned={fillPlanned}
            isOwner={isOwner}
            myEmployeeId={myEmployeeId}
            onDone={() => setMode('view')}
          />
        )}

        {/* 대타 / 교대 요청 */}
        {(mode === 'substitute' || mode === 'exchange') && subShift && (
          <div className="space-y-4">
            <p className="text-sm text-content-muted">
              내 <span className="text-content">{subShift.partName ?? plannedLabel(subShift)}</span> · {date} 근무를{' '}
              {mode === 'substitute' ? '대신할 사람에게 요청합니다.' : '상대의 다른 근무와 맞바꿉니다.'}
            </p>
            <div>
              <p className="mb-1 text-sm font-medium text-content-muted">
                {mode === 'substitute' ? '대상 근무자' : '교대 상대'}
              </p>
              <Dropdown
                value={targetId}
                options={targetOptions}
                onChange={(v) => {
                  setTargetId(Number(v))
                  setExShiftId(null) // 상대가 바뀌면 근무 선택 초기화
                }}
                placeholder="근무자 선택"
              />
            </div>
            {mode === 'exchange' && (
              <div>
                <p className="mb-1 text-sm font-medium text-content-muted">맞바꿀 상대 근무</p>
                {targetId == null ? (
                  <p className="text-sm text-content-subtle">상대를 먼저 선택하세요.</p>
                ) : targetShiftOptions.length === 0 ? (
                  <p className="text-sm text-content-subtle">이번 달에 선택할 상대 근무가 없습니다.</p>
                ) : (
                  <Dropdown
                    value={exShiftId}
                    options={targetShiftOptions}
                    onChange={(v) => setExShiftId(Number(v))}
                    placeholder="상대 근무 선택"
                  />
                )}
              </div>
            )}
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="메모 (선택)"
              rows={2}
              className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
            />
            <button
              onClick={() => swapM.mutate(mode === 'substitute' ? 'SUBSTITUTE' : 'EXCHANGE')}
              disabled={!targetId || (mode === 'exchange' && !exShiftId) || swapM.isPending}
              className="w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
            >
              {mode === 'substitute' ? '대타 요청 보내기' : '교대 요청 보내기'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
