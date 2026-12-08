import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { shiftApi, SHIFT_QUERY_KEYS, plannedLabel, timeOf, type Shift, type TodayShifts } from '../../api/shifts'
import { meApi } from '../../api/me'
import { useStoreStore } from '../../store/storeStore'
import { confirmDialog } from '../../store/confirmStore'

const MINUTE = 60_000
const EARLY_LIMIT = 30 * MINUTE // 예정보다 이만큼 넘게 이르면 확인창
const MISSED_AFTER_END = 3 * 60 * MINUTE // 예정 종료 후 이만큼 지나도 근무 중이면 퇴근 누락
const MISSED_NO_PLAN = 12 * 60 * MINUTE // 예정 없는 근무는 출근 후 이만큼 지나면 퇴근 누락

// 현재 매장에서 내 오늘 상태
type ClockStatus =
  | { kind: 'OFF' } // 휴무일: 오늘 예정 근무 없음
  | { kind: 'BEFORE'; shift: Shift } // 출근 전
  | { kind: 'BREAK'; shift: Shift } // 휴게 중: 예정 2개 이상 중 앞 근무를 마치고 다음 근무 대기
  | { kind: 'DONE' } // 퇴근 완료: 오늘 예정 근무를 모두 기록함
  | { kind: 'WORKING'; shift: Shift } // 근무 중
  | { kind: 'MISSED'; shift: Shift } // 퇴근 누락: 퇴근 안 한 채 너무 오래 지남

const META: Record<ClockStatus['kind'], { label: string; action: string; dot: string }> = {
  OFF: { label: '휴무일', action: '출근', dot: 'bg-content-subtle' },
  BEFORE: { label: '출근 전', action: '출근', dot: 'bg-primary' },
  BREAK: { label: '휴게 중', action: '출근', dot: 'bg-warning' },
  DONE: { label: '퇴근 완료', action: '출근', dot: 'bg-content-subtle' },
  WORKING: { label: '근무 중', action: '퇴근', dot: 'bg-success' },
  MISSED: { label: '퇴근 누락', action: '입력', dot: 'bg-danger' },
}

const toDate = (dt: string) => new Date(dt) // "2026-11-12T09:00:00" → 로컬 시각
const hasPlan = (s: Shift) => s.plannedStart != null && s.plannedEnd != null

function getStatus(data: TodayShifts, storeId: number, now: Date): ClockStatus {
  const shifts = data.shifts.filter((s) => s.storeId === storeId && s.type !== 'OFF')

  const open = shifts.find((s) => s.clockIn != null && s.clockOut == null)
  if (open) {
    // 예정이 있으면 예정 종료 기준, 없으면 출근 시각 기준으로 누락 판단
    const limit = open.plannedEnd
      ? toDate(open.plannedEnd).getTime() + MISSED_AFTER_END
      : toDate(open.clockIn!).getTime() + MISSED_NO_PLAN
    return now.getTime() > limit ? { kind: 'MISSED', shift: open } : { kind: 'WORKING', shift: open }
  }

  const today = shifts.filter((s) => s.workDate === data.date)
  const planned = today.filter(hasPlan)
  const remaining = planned.filter((s) => s.clockIn == null)
  if (remaining.length === 0) return today.length === 0 ? { kind: 'OFF' } : { kind: 'DONE' }
  // 서버가 시작 시각 순으로 정렬해 주므로 첫 번째가 다음 근무
  return remaining.length < planned.length ? { kind: 'BREAK', shift: remaining[0] } : { kind: 'BEFORE', shift: remaining[0] }
}

// 버튼을 눌렀을 때 실수 방지 확인이 필요하면 문구를 돌려준다
function confirmMessage(status: ClockStatus, now: Date): { title: string; message: string } | null {
  switch (status.kind) {
    case 'BEFORE':
    case 'BREAK': {
      const start = status.shift.plannedStart!
      const left = toDate(start).getTime() - now.getTime()
      if (left <= EARLY_LIMIT) return null
      return {
        title: '예정보다 이른 출근',
        message: `예정 출근(${timeOf(start)})까지 ${Math.round(left / MINUTE)}분 남았습니다. 지금 출근을 기록할까요?`,
      }
    }
    case 'WORKING': {
      const end = status.shift.plannedEnd
      if (!end) return null
      const left = toDate(end).getTime() - now.getTime()
      if (left <= EARLY_LIMIT) return null
      return {
        title: '예정보다 이른 퇴근',
        message: `예정 퇴근(${timeOf(end)})까지 ${Math.round(left / MINUTE)}분 남았습니다. 지금 퇴근을 기록할까요?`,
      }
    }
    default:
      return null
  }
}

// 휴무일·퇴근 완료에서 출근을 누를 때의 안내 (동의하면 바로 출근 기록)
const OFF_NOTICE: Record<'OFF' | 'DONE', { title: string; message: string }> = {
  OFF: { title: '근무 예정일이 아닙니다', message: '오늘은 예정된 근무가 없습니다. 지금 출근을 기록할까요?' },
  DONE: { title: '오늘 근무를 마쳤습니다', message: '오늘 예정된 근무를 모두 기록했습니다. 지금 출근을 기록할까요?' },
}

// 헤더의 출퇴근 버튼: [상태 점 + 상태]. 현재 매장 기준
// 지난 기록 수정은 매장 달력의 날짜 화면에서 한다
export default function ClockButton() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const storeId = useStoreStore((s) => s.currentStoreId)

  // 시간이 지나면 상태가 바뀌므로(퇴근 누락 등) 1분마다 다시 판단
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), MINUTE)
    return () => clearInterval(id)
  }, [])

  const { data } = useQuery({
    queryKey: ['shiftsToday'],
    queryFn: () => shiftApi.today(),
    staleTime: MINUTE,
    refetchInterval: 5 * MINUTE, // 자정이 지나면 오늘 날짜가 바뀌도록
  })
  // 이 매장의 연동된 근무자 프로필이 있을 때만 표시 (사장은 본인 프로필)
  const { data: profiles } = useQuery({
    queryKey: ['myProfiles'],
    queryFn: () => meApi.profiles(),
  })

  const clockM = useMutation({
    mutationFn: (kind: 'in' | 'out') => (kind === 'in' ? shiftApi.clockIn(storeId!) : shiftApi.clockOut(storeId!)),
    onSuccess: () => {
      SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
    },
  })

  const linked = profiles?.some((p) => p.storeId === storeId && p.linkStatus === 'LINKED')
  if (!data || storeId == null || !linked) return null

  const status = getStatus(data, storeId, now)
  const meta = META[status.kind]
  const offDuty = status.kind === 'OFF' || status.kind === 'DONE'

  // 매장 달력의 그 근무 수정 화면으로 (fill: 실제 시각을 예정으로 채움)
  const goEdit = (s: Shift, fill = false) =>
    navigate(`/schedule?date=${s.workDate}&edit=${s.id}${fill ? '&fill=planned' : ''}`)

  const onClick = async () => {
    const clickedAt = new Date()
    if (status.kind === 'MISSED') {
      const s = status.shift
      const ok = await confirmDialog({
        title: '퇴근 기록이 없습니다',
        message: `${s.workDate.slice(5).replace('-', '/')} ${timeOf(s.clockIn!)} 출근 기록에 퇴근 시각이 없습니다. 퇴근 시각을 입력할까요?`,
        confirmText: '입력하러 가기',
      })
      if (ok) goEdit(s)
      return
    }
    if (status.kind !== 'WORKING') {
      // 이미 기록된 예정 근무 시간 안에서 다시 출근: 새로 만들지 않고 그 기록 수정으로 안내
      const recorded = data.shifts.find(
        (s) =>
          s.storeId === storeId &&
          s.type !== 'OFF' &&
          s.clockIn != null &&
          hasPlan(s) &&
          clickedAt >= toDate(s.plannedStart!) &&
          clickedAt <= toDate(s.plannedEnd!),
      )
      if (recorded) {
        const ok = await confirmDialog({
          title: '이미 기록이 있습니다',
          message: `이미 예정 근무 시간(${plannedLabel(recorded)})에 근무 기록이 있습니다. 수정하시겠습니까?`,
          confirmText: '수정하기',
        })
        if (ok) goEdit(recorded)
        return
      }
    }
    // 휴무일·퇴근 완료: 안내 후 동의하면 바로 출근 (예정 없는 추가 근무로 기록됨)
    if (status.kind === 'OFF' || status.kind === 'DONE') {
      if (await confirmDialog({ ...OFF_NOTICE[status.kind], confirmText: '출근' })) clockM.mutate('in')
      return
    }
    // 예정 근무가 이미 끝났으면 지금 출근 대신 직접 입력으로 안내 (예정 시각을 미리 채움)
    if ((status.kind === 'BEFORE' || status.kind === 'BREAK') && clickedAt > toDate(status.shift.plannedEnd!)) {
      const s = status.shift
      const ok = await confirmDialog({
        title: '예정 근무가 끝났습니다',
        message: `${s.partName ? `${s.partName} ` : ''}${plannedLabel(s)} 예정 근무가 이미 끝났습니다. 근무 기록을 직접 입력할까요?`,
        confirmText: '입력하기',
      })
      if (ok) goEdit(s, true)
      return
    }
    const confirm = confirmMessage(status, clickedAt)
    if (confirm && !(await confirmDialog({ ...confirm, confirmText: meta.action }))) return
    clockM.mutate(status.kind === 'WORKING' ? 'out' : 'in')
  }

  return (
    <button
      onClick={onClick}
      disabled={clockM.isPending}
      className={[
        'inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40',
        offDuty ? 'opacity-50' : '', // 휴무일·퇴근 완료는 꺼진 것처럼
      ].join(' ')}
    >
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} />
      <span className="text-content-muted">{meta.label}</span>
      {/* <span className="text-content-subtle">·</span> */}
      {/* <span className="font-medium text-content">{meta.action}</span> */}
    </button>
  )
}
