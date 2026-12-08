import { api } from '../lib/axios'

// 근무 구분: 일반 / 추가 근무 / 휴무
export type ShiftType = 'REGULAR' | 'EXTRA' | 'OFF'
// 진행 상태: 예정(근무 전·근무 중) / 근무 완료
export type ShiftStatus = 'PLANNED' | 'DONE'
// 실제 시각을 기록한 방식: 출퇴근 버튼 / 자정 자동 확정(예정대로) / 직접 입력·수정
export type ShiftSource = 'CLOCK' | 'AUTO' | 'MANUAL'

// 서버의 ShiftResponse와 대응. 하루 한 사람의 근무 한 건 = 예정 + 실제
// 근무자가 동료의 근무를 보면 실제 기록(clockIn~memo)은 비어서 온다
export interface Shift {
  id: number
  storeId: number
  storeName: string
  employeeId: number
  employeeName: string
  workDate: string // "2026-11-12" (자정을 넘긴 근무는 시작한 날)
  partId: number | null
  partName: string | null
  plannedStart: string | null // "2026-11-12T09:00:00". 예정 없는 추가 근무면 null
  plannedEnd: string | null
  clockIn: string | null
  clockOut: string | null // 출근만 있으면 근무 중 (지난 날짜면 퇴근 누락)
  breakMinutes: number
  workedMinutes: number
  hourlyWage: number | null // 이 근무에 적용하는 시급 (동료 근무면 null)
  estimatedWage: number | null
  source: ShiftSource | null
  editedAt: string | null
  memo: string | null
  type: ShiftType
  status: ShiftStatus
}

// 근무 한 건 등록·수정. 시각은 근무일 기준 "HH:mm" (종료가 시작보다 이르면 서버가 다음 날로 계산)
export interface ShiftInput {
  employeeId?: number // 사장만 (근무자는 항상 본인)
  workDate: string
  partId: number | null
  plannedStart: string | null
  plannedEnd: string | null
  clockIn: string | null
  clockOut: string | null
  breakMinutes: number
  memo?: string
  type?: ShiftType
}

// 달력 다중 선택 일괄 생성 (날짜 수 x 근무자 수)
export interface ShiftBulkInput {
  dates: string[]
  employeeIds?: number[] // 사장만
  partId: number | null
  startTime: string
  endTime: string
  type?: ShiftType
}

export interface ShiftBulkResult {
  createdCount: number
  skippedCount: number
  created: Shift[]
}

// 헤더 출퇴근 버튼용: 오늘 내 근무 + 퇴근 안 한 근무 (모든 매장)
export interface TodayShifts {
  date: string
  shifts: Shift[]
}

export const shiftApi = {
  // 매장 달력 (사장·연동 근무자)
  list: (storeId: number, from: string, to: string): Promise<Shift[]> =>
    api.get(`/stores/${storeId}/shifts`, { params: { from, to } }).then((r) => r.data.data),

  create: (storeId: number, body: ShiftInput): Promise<Shift> =>
    api.post(`/stores/${storeId}/shifts`, body).then((r) => r.data.data),

  bulk: (storeId: number, body: ShiftBulkInput): Promise<ShiftBulkResult> =>
    api.post(`/stores/${storeId}/shifts/bulk`, body).then((r) => r.data.data),

  update: (storeId: number, id: number, body: ShiftInput): Promise<Shift> =>
    api.put(`/stores/${storeId}/shifts/${id}`, body).then((r) => r.data.data),

  // 휴무 처리 / 휴무 취소 (사장)
  changeType: (storeId: number, id: number, type: ShiftType): Promise<Shift> =>
    api.put(`/stores/${storeId}/shifts/${id}/type`, { type }).then((r) => r.data.data),

  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/shifts/${id}`).then(() => undefined),

  clockIn: (storeId: number): Promise<Shift> =>
    api.post(`/stores/${storeId}/shifts/clock-in`).then((r) => r.data.data),

  clockOut: (storeId: number): Promise<Shift> =>
    api.post(`/stores/${storeId}/shifts/clock-out`).then((r) => r.data.data),

  // 내 통합 달력 (연동된 모든 매장)
  mine: (from: string, to: string): Promise<Shift[]> =>
    api.get('/me/shifts', { params: { from, to } }).then((r) => r.data.data),

  today: (): Promise<TodayShifts> => api.get('/me/shifts/today').then((r) => r.data.data),
}

// 근무가 바뀌면 다시 불러야 하는 쿼리들 (매장 달력, 내 달력, 출퇴근 버튼, 급여)
export const SHIFT_QUERY_KEYS = [['shifts'], ['myShifts'], ['shiftsToday'], ['payroll'], ['myPayroll']]

// ---- 표시용 도우미 ----

// "2026-11-12T09:02:00" → "09:02"
export const timeOf = (dt: string) => dt.slice(11, 16)

// 근무일과 다른 날이면 "익일 " 붙임
export const timeOnDay = (dt: string, workDate: string) =>
  `${dt.slice(0, 10) !== workDate ? '익일 ' : ''}${timeOf(dt)}`

export const plannedLabel = (s: Shift) =>
  s.plannedStart && s.plannedEnd ? `${timeOf(s.plannedStart)}~${timeOnDay(s.plannedEnd, s.workDate)}` : '예정 없음'

export function fmtMinutes(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m}분`
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`
}

export const SOURCE_LABEL: Record<ShiftSource, string> = {
  CLOCK: '버튼 기록',
  AUTO: '예정대로',
  MANUAL: '수정됨',
}

// 출근만 있고 퇴근이 없는데 근무일이 지났으면 퇴근 누락
export const isMissedClockOut = (s: Shift, todayISO: string) => !!s.clockIn && !s.clockOut && s.workDate < todayISO
