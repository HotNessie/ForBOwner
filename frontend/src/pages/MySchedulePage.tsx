import { useMemo, useState } from 'react'
import { useQuery, useQueries } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { shiftApi, fmtMinutes, isMissedClockOut, plannedLabel, timeOf, timeOnDay, type Shift } from '../api/shifts'
import { meApi } from '../api/me'
import { toISODate, buildMonthMatrix } from '../lib/date'
import WageSummary from '../components/schedule/WageSummary'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 매장 구분용 색 팔레트 (매장 id 순으로 배정)
const STORE_PALETTE = [
  'bg-primary/25 text-accent',
  'bg-success/20 text-success',
  'bg-warning/20 text-warning',
  'bg-danger/20 text-danger',
  'bg-accent/20 text-content',
]

export default function MySchedulePage() {
  // ?month=2026-11 로 들어오면 그 달부터 (내 매장 > 지난 매장의 "기록 보기")
  const [searchParams] = useSearchParams()
  const [cursor, setCursor] = useState(() => {
    const m = /^(\d{4})-(\d{2})$/.exec(searchParams.get('month') ?? '')
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, 1)
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [modalDate, setModalDate] = useState<string | null>(null)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const matrix = useMemo(() => buildMonthMatrix(year, month), [year, month])
  const from = toISODate(matrix[0][0])
  const to = toISODate(matrix[matrix.length - 1][6])
  const monthFrom = toISODate(new Date(year, month, 1))
  const monthTo = toISODate(new Date(year, month + 1, 0))

  // 여러 매장 통합 내 근무
  const { data: slots = [], isLoading, isError } = useQuery({
    queryKey: ['myShifts', from, to],
    queryFn: () => shiftApi.mine(from, to),
  })

  // 연동 매장 목록 (매장 색 + 급여 조회 대상)
  const { data: profiles = [] } = useQuery({
    queryKey: ['myProfiles'],
    queryFn: () => meApi.profiles(),
  })

  // 퇴사한 매장 프로필 (달력에 지난 근무가 나오므로 급여 합계에도 포함)
  const { data: pastProfiles = [] } = useQuery({
    queryKey: ['myPastProfiles'],
    queryFn: () => meApi.pastProfiles(),
  })

  // 프로필별 이번 달 급여(예상·확정) 병렬 조회 → 합산
  const payrollQueries = useQueries({
    queries: [...profiles, ...pastProfiles].map((p) => ({
      queryKey: ['myPayroll', 'profile', p.employeeId, monthFrom, monthTo],
      queryFn: () => meApi.profilePayroll(p.employeeId, monthFrom, monthTo),
    })),
  })
  const totalExpected = payrollQueries.reduce((sum, q) => sum + (q.data?.expectedWage ?? 0), 0)
  const totalActual = payrollQueries.reduce((sum, q) => sum + (q.data?.actualWage ?? 0), 0)

  // 매장 색 매핑 (id 오름차순)
  const storeColorMap = useMemo(() => {
    const ids = [...new Set(slots.map((s) => s.storeId))].sort((a, b) => a - b)
    const map = new Map<number, string>()
    ids.forEach((id, i) => map.set(id, STORE_PALETTE[i % STORE_PALETTE.length]))
    return map
  }, [slots])

  const byDate = useMemo(() => {
    const map = new Map<string, Shift[]>()
    for (const s of slots) {
      const arr = map.get(s.workDate) ?? []
      arr.push(s)
      map.set(s.workDate, arr)
    }
    return map
  }, [slots])

  const todayISO = toISODate(new Date())
  const goPrev = () => setCursor(new Date(year, month - 1, 1))
  const goNext = () => setCursor(new Date(year, month + 1, 1))

  const modalSlots = modalDate ? byDate.get(modalDate) ?? [] : []

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* 월 이동 + 급여 (예상/확정 전환) */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button onClick={goPrev} className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content">
            <ChevronLeft size={20} />
          </button>
          <h2 className="min-w-24 text-center text-lg font-semibold text-content">
            {year}.{String(month + 1).padStart(2, '0')}
          </h2>
          <button onClick={goNext} className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content">
            <ChevronRight size={20} />
          </button>
        </div>
        <WageSummary
          expected={totalExpected}
          actual={totalActual}
          expectedLabel="받을 예상 임금(전체 매장)"
          actualLabel="확정 임금(전체 매장)"
        />
      </div>

      {/* 달력 */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={[
                'py-2 text-center text-xs font-medium',
                i === 0 ? 'text-danger' : i === 6 ? 'text-primary' : 'text-content-muted',
              ].join(' ')}
            >
              {w}
            </div>
          ))}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          {matrix.map((week, wi) => (
            <div key={wi} className="grid min-h-0 flex-1 grid-cols-7 overflow-hidden border-b border-border">
              {week.map((day) => {
                const iso = toISODate(day)
                const inMonth = day.getMonth() === month
                const isToday = iso === todayISO
                const daySlots = (byDate.get(iso) ?? []).filter((s) => s.type !== 'OFF')
                const dow = day.getDay()

                return (
                  <button
                    key={iso}
                    onClick={() => setModalDate(iso)}
                    className={[
                      'flex min-h-0 flex-col items-stretch gap-0.5 overflow-hidden p-1 text-left hover:bg-surface',
                      inMonth ? '' : 'opacity-40',
                    ].join(' ')}
                  >
                    <div
                      className={[
                        'flex h-5 w-5 items-center justify-center rounded-full text-xs',
                        isToday
                          ? 'bg-primary text-white'
                          : dow === 0
                            ? 'text-danger'
                            : dow === 6
                              ? 'text-primary'
                              : 'text-content',
                      ].join(' ')}
                    >
                      {day.getDate()}
                    </div>

                    {/* 내 근무: 매장명(매장 색). 개인은 하루 근무가 적어 전부 표시 */}
                    <div className="mt-0.5 min-h-0 flex-1 space-y-0.5 overflow-hidden">
                      {daySlots.map((s) => (
                        <div
                          key={s.id}
                          className={[
                            'truncate rounded px-1 py-0.5 text-[10px]',
                            storeColorMap.get(s.storeId) ?? 'bg-surface-2 text-content-muted',
                          ].join(' ')}
                        >
                          {s.storeName}
                        </div>
                      ))}
                    </div>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {isLoading && <p className="mt-2 text-sm text-content-muted">불러오는 중...</p>}
      {isError && <p className="mt-2 text-sm text-danger">일정을 불러오지 못했습니다.</p>}

      {/* 날짜 상세 모달 (읽기 전용) */}
      {modalDate && (
        <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setModalDate(null)} />
          <div className="relative z-10 max-h-[80vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-surface p-4 sm:max-w-md sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-content">{modalDate} 내 근무</h3>
              <button onClick={() => setModalDate(null)} className="text-content-subtle hover:text-content" aria-label="닫기">
                <X size={18} />
              </button>
            </div>
            {modalSlots.length === 0 ? (
              <p className="text-sm text-content-muted">근무가 없습니다.</p>
            ) : (
              <ul className="space-y-1.5">
                {modalSlots.map((s) => (
                  <li key={s.id} className="rounded-lg border border-border bg-surface-2 px-3 py-2">
                    <div className={`flex items-center gap-3 ${s.type === 'OFF' ? 'opacity-50' : ''}`}>
                      <span className={`shrink-0 text-xs text-content-muted ${s.type === 'OFF' ? 'line-through' : ''}`}>
                        {plannedLabel(s)}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-content">{s.storeName}</span>
                      {s.partName && <span className="shrink-0 text-sm text-content-muted">{s.partName}</span>}
                      {s.type === 'OFF' && <span className="shrink-0 text-xs text-danger">휴무</span>}
                      {s.type === 'EXTRA' && <span className="shrink-0 text-xs text-success">추가</span>}
                    </div>
                    {/* 실제 기록 (수정은 매장 달력에서) */}
                    {s.type !== 'OFF' && s.clockIn && (
                      <p className={`mt-1 text-xs ${isMissedClockOut(s, todayISO) ? 'text-danger' : 'text-content-subtle'}`}>
                        {s.clockOut
                          ? `실제 ${timeOf(s.clockIn)}~${timeOnDay(s.clockOut, s.workDate)} · ${fmtMinutes(s.workedMinutes)}`
                          : `${timeOf(s.clockIn)} 출근 · ${isMissedClockOut(s, todayISO) ? '퇴근 누락' : '근무 중'}`}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
