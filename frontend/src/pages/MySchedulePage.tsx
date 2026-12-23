import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueries, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react'
import { shiftApi, SHIFT_QUERY_KEYS, fmtMinutes, isMissedClockOut, plannedLabel, timeOf, timeOnDay, type Shift } from '../api/shifts'
import { meApi, type MyProfile } from '../api/me'
import { toISODate, buildMonthMatrix } from '../lib/date'
import WageSummary from '../components/schedule/WageSummary'
import BulkShiftSheet from '../components/schedule/BulkShiftSheet'
import Sheet from '../components/ui/Sheet'
import { useHeaderActions } from '../context/headerSettings'
import ShiftForm from '../components/schedule/ShiftForm'
import { confirmDialog } from '../store/confirmStore'
import { useStoreStore } from '../store/storeStore'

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

  // 다중 등록 모드: 날짜 칸을 여러 개 고른 뒤 매장을 정해 한 번에 생성 (매장 달력과 같은 방식)
  const [selecting, setSelecting] = useState(false)
  const [selectedDates, setSelectedDates] = useState<string[]>([])
  const [bulkStep, setBulkStep] = useState<null | 'pickStore' | MyProfile>(null)
  const currentStoreId = useStoreStore((s) => s.currentStoreId)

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

  // 헤더 기어 옆 근무 편집 버튼 (근무 중인 매장이 있을 때만, 선택 모드 중에는 숨김)
  useHeaderActions(
    profiles.length > 0 && !selecting ? (
      <button
        onClick={() => setSelecting(true)}
        className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content"
        aria-label="근무 편집"
        title="근무 편집"
      >
        <Pencil size={18} />
      </button>
    ) : null,
    [profiles.length, selecting],
  )

  const toggleDate = (iso: string) =>
    setSelectedDates((ds) => (ds.includes(iso) ? ds.filter((d) => d !== iso) : [...ds, iso]))
  // 요일 헤더: 이번 달의 그 요일을 모두 선택, 이미 모두 선택돼 있으면 해제
  const toggleWeekday = (dow: number) => {
    const days = matrix
      .flat()
      .filter((d) => d.getMonth() === month && d.getDay() === dow)
      .map(toISODate)
    const allOn = days.every((d) => selectedDates.includes(d))
    setSelectedDates((ds) => (allOn ? ds.filter((d) => !days.includes(d)) : [...new Set([...ds, ...days])]))
  }
  const endSelecting = () => {
    setSelecting(false)
    setSelectedDates([])
    setBulkStep(null)
  }
  // 다음: 매장이 하나면 바로 입력, 여러 곳이면 매장부터 (지금 선택된 매장을 맨 앞에)
  const goNextStep = () => setBulkStep(profiles.length === 1 ? profiles[0] : 'pickStore')
  const orderedProfiles = [...profiles].sort(
    (a, b) => Number(b.storeId === currentStoreId) - Number(a.storeId === currentStoreId),
  )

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

      {/* 다중 등록 모드 안내 바 */}
      {selecting && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2">
          <p className="min-w-0 flex-1 text-xs text-content-muted">
            {selectedDates.length > 0 ? `${selectedDates.length}일 선택됨` : '근무를 수정할 날짜를 선택해주세요'}
          </p>
          {selectedDates.length > 0 && (
            <button onClick={() => setSelectedDates([])} className="shrink-0 text-xs text-content-subtle hover:text-content">
              선택 해제
            </button>
          )}
          <button
            onClick={goNextStep}
            disabled={selectedDates.length === 0}
            className="shrink-0 rounded-md bg-primary px-3 py-1 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            다음
          </button>
          <button onClick={endSelecting} className="shrink-0 text-content-subtle hover:text-content" aria-label="취소">
            <X size={16} />
          </button>
        </div>
      )}

      {/* 달력. 다중 등록 모드에서는 요일을 누르면 그 요일 전체 선택 */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map((w, i) => (
            <button
              key={w}
              type="button"
              disabled={!selecting}
              onClick={() => toggleWeekday(i)}
              className={[
                'py-2 text-center text-xs font-medium',
                i === 0 ? 'text-danger' : i === 6 ? 'text-primary' : 'text-content-muted',
                selecting ? 'hover:bg-surface-2' : '',
              ].join(' ')}
            >
              {w}
            </button>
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
                const chosen = selecting && selectedDates.includes(iso)

                return (
                  <button
                    key={iso}
                    onClick={() => (selecting ? toggleDate(iso) : setModalDate(iso))}
                    className={[
                      'flex min-h-0 flex-col items-stretch gap-0.5 overflow-hidden p-1 text-left',
                      chosen ? 'bg-primary/20 ring-1 ring-inset ring-primary' : 'hover:bg-surface',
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

      {/* 날짜 상세: 내 근무 보기 + 등록·수정·삭제 (선택된 매장과 상관없이 근무 중인 모든 매장) */}
      {/* 다중 등록: 매장 선택 → 시간 입력 */}
      {bulkStep === 'pickStore' && (
        <Sheet title="어느 매장 근무를 추가할까요?" onClose={() => setBulkStep(null)}>
          <ul className="space-y-1.5">
            {orderedProfiles.map((p) => (
              <li key={p.employeeId}>
                <button
                  onClick={() => setBulkStep(p)}
                  className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-left text-sm text-content hover:border-primary"
                >
                  {p.storeName}
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
      {bulkStep && bulkStep !== 'pickStore' && (
        <BulkShiftSheet
          storeId={bulkStep.storeId}
          storeName={bulkStep.storeName}
          dates={[...selectedDates].sort()}
          isOwner={false}
          onClose={() => setBulkStep(null)}
          onCreated={endSelecting}
        />
      )}

      {modalDate && (
        <DayModal date={modalDate} slots={modalSlots} profiles={profiles} onClose={() => setModalDate(null)} />
      )}
    </div>
  )
}

// 날짜 상세 창
//  - 지금 근무 중인 매장의 근무만 수정·삭제 가능 (퇴사한 매장 기록은 보기만)
//  - 근무 추가: 근무 중인 매장이 여러 곳이면 매장부터 고름
type Mode = { kind: 'view' } | { kind: 'pickStore' } | { kind: 'form'; profile: MyProfile; shift?: Shift }

function DayModal({
  date,
  slots,
  profiles,
  onClose,
}: {
  date: string
  slots: Shift[]
  profiles: MyProfile[]
  onClose: () => void
}) {
  const qc = useQueryClient()
  const currentStoreId = useStoreStore((s) => s.currentStoreId)
  const todayISO = toISODate(new Date())
  const [mode, setMode] = useState<Mode>({ kind: 'view' })

  const profileOf = (storeId: number) => profiles.find((p) => p.storeId === storeId)

  const removeM = useMutation({
    mutationFn: (s: Shift) => shiftApi.remove(s.storeId, s.id),
    onSuccess: () => SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
  })
  const remove = async (s: Shift) => {
    const ok = await confirmDialog({
      message: `${s.storeName} ${date} 근무를 삭제할까요?`,
      confirmText: '삭제',
      danger: true,
    })
    if (ok) removeM.mutate(s)
  }

  // 근무 추가: 매장이 하나면 바로 입력, 여러 곳이면 매장 선택 (지금 선택된 매장을 맨 앞에)
  const startAdd = () => {
    if (profiles.length === 1) setMode({ kind: 'form', profile: profiles[0] })
    else setMode({ kind: 'pickStore' })
  }
  const orderedProfiles = [...profiles].sort(
    (a, b) => Number(b.storeId === currentStoreId) - Number(a.storeId === currentStoreId),
  )

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-surface p-4 sm:max-w-md sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          {mode.kind === 'view' ? (
            <h3 className="text-base font-semibold text-content">{date} 내 근무</h3>
          ) : (
            <button
              onClick={() => setMode({ kind: 'view' })}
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

        {mode.kind === 'view' && (
          <>
            {slots.length === 0 ? (
              <p className="text-sm text-content-muted">근무가 없습니다.</p>
            ) : (
              <ul className="space-y-1.5">
                {slots.map((s) => {
                  const profile = profileOf(s.storeId) // 없으면 퇴사한 매장 → 보기만
                  return (
                    <li key={s.id} className="rounded-lg border border-border bg-surface-2 px-3 py-2">
                      <div className={`flex items-center gap-3 ${s.type === 'OFF' ? 'opacity-50' : ''}`}>
                        <span className={`shrink-0 text-xs text-content-muted ${s.type === 'OFF' ? 'line-through' : ''}`}>
                          {plannedLabel(s)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm text-content">{s.storeName}</span>
                        {s.partName && <span className="shrink-0 text-sm text-content-muted">{s.partName}</span>}
                        {s.type === 'OFF' && <span className="shrink-0 text-xs text-danger">휴무</span>}
                        {s.type === 'EXTRA' && <span className="shrink-0 text-xs text-success">추가</span>}
                        {profile && (
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              onClick={() => setMode({ kind: 'form', profile, shift: s })}
                              className="text-content-subtle hover:text-content"
                              aria-label="근무 수정"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => remove(s)}
                              disabled={removeM.isPending}
                              className="text-content-subtle hover:text-danger"
                              aria-label="근무 삭제"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                      {s.type !== 'OFF' && s.clockIn && (
                        <p className={`mt-1 text-xs ${isMissedClockOut(s, todayISO) ? 'text-danger' : 'text-content-subtle'}`}>
                          {s.clockOut
                            ? `실제 ${timeOf(s.clockIn)}~${timeOnDay(s.clockOut, s.workDate)} · ${fmtMinutes(s.workedMinutes)}`
                            : `${timeOf(s.clockIn)} 출근 · ${isMissedClockOut(s, todayISO) ? '퇴근 누락' : '근무 중'}`}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            {profiles.length > 0 && (
              <button
                onClick={startAdd}
                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover"
              >
                <Plus size={16} /> 근무 추가
              </button>
            )}
          </>
        )}

        {/* 매장 선택 (근무 중인 매장이 여러 곳일 때) */}
        {mode.kind === 'pickStore' && (
          <div>
            <p className="mb-2 text-sm text-content-muted">어느 매장 근무를 추가할까요?</p>
            <ul className="space-y-1.5">
              {orderedProfiles.map((p) => (
                <li key={p.employeeId}>
                  <button
                    onClick={() => setMode({ kind: 'form', profile: p })}
                    className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-left text-sm text-content hover:border-primary"
                  >
                    {p.storeName}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* 근무 입력·수정 (그 매장의 내 근무로. 사장이어도 내 일정에서는 본인 근무만) */}
        {mode.kind === 'form' && (
          <>
            <p className="mb-2 text-xs text-content-subtle">{mode.profile.storeName}</p>
            <ShiftForm
              key={mode.shift?.id ?? `new-${mode.profile.storeId}`}
              storeId={mode.profile.storeId}
              date={date}
              shift={mode.shift}
              isOwner={false}
              myEmployeeId={mode.profile.employeeId}
              onDone={() => setMode({ kind: 'view' })}
            />
          </>
        )}
      </div>
    </div>
  )
}
