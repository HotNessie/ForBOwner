import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CalendarPlus } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { useAuthStore } from '../store/authStore'
import { shiftApi, type Shift } from '../api/shifts'
import { payrollApi } from '../api/payroll'
import { meApi } from '../api/me'
import { memberApi } from '../api/members'
import { toISODate, buildMonthMatrix } from '../lib/date'
import { useHeaderActions, useHeaderSettings } from '../context/headerSettings'
import DayDetailModal, { type InitialEdit } from '../components/schedule/DayDetailModal'
import BulkShiftSheet from '../components/schedule/BulkShiftSheet'
import WageSummary from '../components/schedule/WageSummary'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 파트 구분용 배경/글자 색 팔레트 (시작시간 순으로 배정)
const PART_PALETTE = [
  'bg-primary/25 text-accent',
  'bg-success/20 text-success',
  'bg-warning/20 text-warning',
  'bg-danger/20 text-danger',
  'bg-accent/20 text-content',
]

export default function SchedulePage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const role = useAuthStore((s) => s.user?.role)
  const isOwner = role === 'OWNER'

  // 화면에 표시 중인 달의 1일 + 상세 모달 대상 날짜
  const [cursor, setCursor] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [modalDate, setModalDate] = useState<string | null>(null)
  // 날짜 화면을 열면서 바로 띄울 근무 수정 화면
  const [initialEdit, setInitialEdit] = useState<InitialEdit | undefined>(undefined)

  // 근무 추가 모드: 날짜 칸을 눌러 여러 날을 고른 뒤 한 번에 생성
  const [selecting, setSelecting] = useState(false)
  const [selectedDates, setSelectedDates] = useState<string[]>([])
  const [bulkOpen, setBulkOpen] = useState(false)

  // 표시할 근무자 필터 (빈 배열 = 전체). 프론트에서 걸러냄 (사장·근무자 공용)
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([])

  // /schedule?date=2026-11-12 로 들어오면 그 달로 이동해 날짜 화면을 연다
  // &edit=근무ID 가 붙으면 그 근무의 수정 화면으로 (퇴근 누락), &fill=planned 면 실제 시각을 예정으로 채움
  const [searchParams, setSearchParams] = useSearchParams()
  const dateParam = searchParams.get('date')
  useEffect(() => {
    if (!dateParam || !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) return
    const [y, m] = dateParam.split('-').map(Number)
    setCursor(new Date(y, m - 1, 1))
    setModalDate(dateParam)
    const edit = Number(searchParams.get('edit'))
    setInitialEdit(edit ? { shiftId: edit, fillPlanned: searchParams.get('fill') === 'planned' } : undefined)
    setSelectedEmployeeIds([]) // 필터에 가려 수정할 근무가 안 보이는 일이 없도록
    setSearchParams({}, { replace: true }) // 한 번 열고 주소에서 지움 (새로고침 시 다시 열리지 않게)
  }, [dateParam, searchParams, setSearchParams])

  // 한 칸(이름 영역)에 이름을 몇 줄까지 넣을지: 실제 이름 영역 높이 ÷ 실제 한 줄 높이로 계산
  const namesAreaRef = useRef<HTMLDivElement>(null)
  const [rowsPerCell, setRowsPerCell] = useState(3)

  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  // 월 행렬 + 조회 범위(그리드에 보이는 앞뒤 인접월 날짜까지 포함)
  const matrix = useMemo(() => buildMonthMatrix(year, month), [year, month])
  const from = toISODate(matrix[0][0])
  const to = toISODate(matrix[matrix.length - 1][6])

  const { data: shifts = [], isLoading, isError } = useQuery({
    queryKey: ['shifts', storeId, from, to],
    queryFn: () => shiftApi.list(storeId!, from, to),
    enabled: !!storeId,
  })

  // 사장: 매장 급여 (이번 달 1일~말일)
  const monthFrom = toISODate(new Date(year, month, 1))
  const monthTo = toISODate(new Date(year, month + 1, 0))
  const { data: payroll } = useQuery({
    queryKey: ['payroll', storeId, monthFrom, monthTo],
    queryFn: () => payrollApi.get(storeId!, monthFrom, monthTo),
    enabled: !!storeId && isOwner,
  })

  // 근무자: 본인 급여(이 매장, 이번 달) - 서버 집계
  const { data: myPayroll } = useQuery({
    queryKey: ['myPayroll', storeId, monthFrom, monthTo],
    queryFn: () => meApi.myPayroll(storeId!, monthFrom, monthTo),
    enabled: !!storeId && role === 'EMPLOYEE',
  })

  // 본인 employeeId (사장·근무자 공통) - /me/profiles에서 이 매장 프로필. 대타/교대·본인근무 강조에 사용
  const { data: profiles } = useQuery({
    queryKey: ['myProfiles'],
    queryFn: () => meApi.profiles(),
    enabled: !!storeId,
  })
  const myEmployeeId = profiles?.find((p) => p.storeId === storeId)?.employeeId

  // 근무자 필터 후보 (DayDetailModal과 같은 ['members', storeId] 키 → 캐시 공유)
  const { data: members = [] } = useQuery({
    queryKey: ['members', storeId],
    queryFn: () => memberApi.list(storeId!),
    enabled: !!storeId,
  })

  // 선택 필터 적용: 비어 있으면 전체, 아니면 해당 근무자만
  const visibleShifts = useMemo(
    () => (selectedEmployeeIds.length ? shifts.filter((s) => selectedEmployeeIds.includes(s.employeeId)) : shifts),
    [shifts, selectedEmployeeIds],
  )

  // 파트별 색 매핑: 이번 달 근무의 파트를 예정 시작 시각 순으로 정렬해 팔레트 색 배정
  const partColorMap = useMemo(() => {
    const startById = new Map<number, string>()
    for (const s of shifts) {
      if (s.partId != null && s.plannedStart && !startById.has(s.partId)) {
        startById.set(s.partId, s.plannedStart.slice(11))
      }
    }
    const ordered = [...startById.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([id]) => id)
    const map = new Map<number, string>()
    ordered.forEach((id, i) => map.set(id, PART_PALETTE[i % PART_PALETTE.length]))
    return map
  }, [shifts])

  // 날짜별로 근무 묶기 (필터 적용, 휴무 포함 - 달력 칸에서는 휴무를 빼고, 날짜 화면에서는 보여줌)
  const byDate = useMemo(() => {
    const map = new Map<string, Shift[]>()
    for (const s of visibleShifts) {
      const arr = map.get(s.workDate) ?? []
      arr.push(s)
      map.set(s.workDate, arr)
    }
    return map
  }, [visibleShifts])

  // 헤더 기어 메뉴에 근무자 필터 등록 (사장·근무자 공용)
  const toggleEmp = (id: number) =>
    setSelectedEmployeeIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  useHeaderSettings(
    <div>
      <p className="mb-1 px-2 text-sm font-medium text-content-muted">근무자 필터</p>
      <div className="max-h-56 space-y-0.5 overflow-y-auto">
        <button
          onClick={() => setSelectedEmployeeIds([])}
          className={[
            'w-full rounded-md px-2 py-1.5 text-left text-sm',
            selectedEmployeeIds.length === 0 ? 'bg-primary/20 text-content' : 'text-content-muted hover:bg-surface-2',
          ].join(' ')}
        >
          전체
        </button>
        {members.map((m) => {
          const on = selectedEmployeeIds.includes(m.employeeId)
          return (
            <button
              key={m.employeeId}
              onClick={() => toggleEmp(m.employeeId)}
              className={[
                'w-full rounded-md px-2 py-1.5 text-left text-sm',
                on ? 'bg-primary/20 text-content' : 'text-content-muted hover:bg-surface-2',
              ].join(' ')}
            >
              {m.name}
            </button>
          )
        })}
      </div>
    </div>,
    [members, selectedEmployeeIds],
  )

  // 헤더 기어 옆에 근무 추가 버튼 등록 (아이콘만, 선택 모드 중에는 숨김)
  const canAdd = isOwner || myEmployeeId != null
  useHeaderActions(
    canAdd && !selecting ? (
      <button
        onClick={() => setSelecting(true)}
        className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content"
        aria-label="근무 추가"
        title="근무 추가"
      >
        <CalendarPlus size={18} />
      </button>
    ) : null,
    [canAdd, selecting],
  )

  // 이름 영역(첫 칸 기준, flex로 모든 칸 동일 높이)의 실제 높이 ÷ 실제 한 줄 높이 = 들어갈 줄 수
  useLayoutEffect(() => {
    const area = namesAreaRef.current
    if (!area) return
    const GAP = 2 // space-y-0.5 (px)
    const compute = () => {
      const h = area.clientHeight
      const sample = document.querySelector('[data-namerow]') as HTMLElement | null
      const rowH = sample ? sample.getBoundingClientRect().height : 18
      if (h > 0) setRowsPerCell(Math.max(1, Math.floor((h + GAP) / (rowH + GAP))))
    }
    compute()
    const ro = new ResizeObserver(compute)
    ro.observe(area)
    return () => ro.disconnect()
  }, [matrix.length, shifts.length])

  if (!storeId) return <p className="text-content-muted">매장을 먼저 선택하세요.</p>

  const todayISO = toISODate(new Date())
  const goPrev = () => setCursor(new Date(year, month - 1, 1))
  const goNext = () => setCursor(new Date(year, month + 1, 1))

  // ---- 근무 추가(다중 선택) ----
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
    setBulkOpen(false)
  }

  // 헤더 우측 임금 표시값 (예상 = 예정 시간 기준, 확정 = 근무 완료된 실제 시간 기준)
  // 사장: 근무자 필터로 고른 사람들의 합계, 선택이 없으면 매장 총급여
  // 근무자: 필터와 상관없이 본인 임금만 (동료 급여 비공개)
  const picked = isOwner && selectedEmployeeIds.length > 0
    ? payroll?.employees.filter((e) => selectedEmployeeIds.includes(e.employeeId)) ?? []
    : null
  const sumOf = (key: 'expectedWage' | 'actualWage') => picked?.reduce((sum, e) => sum + e[key], 0)
  const expectedWage = !isOwner ? myPayroll?.expectedWage : picked ? sumOf('expectedWage') : payroll?.totalExpectedWage
  const actualWage = !isOwner ? myPayroll?.actualWage : picked ? sumOf('actualWage') : payroll?.totalActualWage
  // 라벨 앞부분: 1명이면 이름, 여러 명이면 "선택 N명"
  const pickedName = selectedEmployeeIds.length === 1
    ? members.find((m) => m.employeeId === selectedEmployeeIds[0])?.name
    : `선택 ${selectedEmployeeIds.length}명`
  const expectedLabel = !isOwner ? '받을 예상 임금' : picked ? `${pickedName} 예상 급여` : '예상 총급여'
  const actualLabel = !isOwner ? '확정 임금' : picked ? `${pickedName} 확정 급여` : '확정 총급여'

  const modalShifts = modalDate ? byDate.get(modalDate) ?? [] : []

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* 월 이동 + 근무 추가 + 급여 (예상/확정 전환) */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button onClick={goPrev} className="rounded-lg text-content-muted hover:bg-surface-2 hover:text-content">
            <ChevronLeft size={20} />
          </button>
          <h2 className="min-w-24 text-center text-lg font-semibold text-content">
            {year}.{String(month + 1).padStart(2, '0')}
          </h2>
          <button onClick={goNext} className="rounded-lg text-content-muted hover:bg-surface-2 hover:text-content">
            <ChevronRight size={20} />
          </button>
        </div>
        <WageSummary
          expected={expectedWage}
          actual={actualWage}
          expectedLabel={expectedLabel}
          actualLabel={actualLabel}
        />
      </div>

      {/* 근무 추가 모드 안내 바 */}
      {selecting && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2">
          <p className="min-w-0 flex-1 text-xs text-content-muted">
            {selectedDates.length > 0
              ? `${selectedDates.length}일 선택됨`
              : '근무를 넣을 날짜를 누르세요. 요일을 누르면 그 요일을 모두 선택합니다.'}
          </p>
          {selectedDates.length > 0 && (
            <button onClick={() => setSelectedDates([])} className="shrink-0 text-xs text-content-subtle hover:text-content">
              선택 해제
            </button>
          )}
          <button onClick={endSelecting} className="shrink-0 text-xs text-content-subtle hover:text-content">
            취소
          </button>
          <button
            onClick={() => setBulkOpen(true)}
            disabled={selectedDates.length === 0}
            className="shrink-0 rounded-md bg-primary px-3 py-1 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            다음
          </button>
        </div>
      )}

      {/* 달력 (남은 높이를 가득 채움) */}
      <div className="flex min-h-0 flex-1 flex-col">
        {/* 요일 헤더 (일=빨강, 토=파랑). 근무 추가 모드에서는 누르면 그 요일 전체 선택 */}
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

        {/* 주 단위 행 (행마다 아래 가로선만) */}
        <div className="flex min-h-0 flex-1 flex-col">
          {matrix.map((week, wi) => (
            <div key={wi} className="grid min-h-0 flex-1 grid-cols-7 overflow-hidden border-b border-border">
              {week.map((day, di) => {
                const iso = toISODate(day)
                const inMonth = day.getMonth() === month
                const isToday = iso === todayISO
                const daySlots = (byDate.get(iso) ?? []).filter((s) => s.type !== 'OFF')
                const dow = day.getDay() // 0=일, 6=토
                const chosen = selecting && selectedDates.includes(iso)

                // 셀에 들어가는 만큼 이름 표시, 넘치면 마지막 한 줄은 "외 N명"
                const overflow = daySlots.length > rowsPerCell
                const shownSlots = overflow ? daySlots.slice(0, Math.max(0, rowsPerCell - 1)) : daySlots
                const extraCount = daySlots.length - shownSlots.length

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
                    {/* 날짜 숫자 (오늘은 채운 원) */}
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

                    {/* 근무자 이름: 셀 높이가 허용하는 만큼 + 넘치면 "외 N명" (본인은 강조) */}
                    <div
                      ref={wi === 0 && di === 0 ? namesAreaRef : undefined}
                      className="mt-0.5 min-h-0 flex-1 space-y-0.5 overflow-hidden"
                    >
                      {shownSlots.map((s) => (
                        <div
                          key={s.id}
                          data-namerow
                          className={[
                            'truncate rounded px-1 py-0.5 text-[10px]',
                            (s.partId != null && partColorMap.get(s.partId)) || 'bg-surface-2 text-content-muted',
                            s.employeeId === myEmployeeId ? 'ring-1 ring-inset ring-primary' : '',
                          ].join(' ')}
                        >
                          {s.employeeName}
                        </div>
                      ))}
                      {overflow && <div className="px-1 text-[10px] text-content-subtle">외 {extraCount}명</div>}
                    </div>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {isLoading && <p className="mt-2 text-sm text-content-muted">불러오는 중...</p>}
      {isError && <p className="mt-2 text-sm text-danger">달력을 불러오지 못했습니다.</p>}

      {/* 날짜 상세 모달 (근무 목록 + 대타/교대/휴무/수정). 수정 화면으로 바로 열 때는 근무를 불러온 뒤에 연다 */}
      {modalDate && !(initialEdit && isLoading) && (
        <DayDetailModal
          key={`${modalDate}:${initialEdit?.shiftId ?? ''}`}
          storeId={storeId}
          date={modalDate}
          shifts={modalShifts}
          monthShifts={shifts}
          isOwner={isOwner}
          myEmployeeId={myEmployeeId}
          initialEdit={initialEdit}
          onClose={() => {
            setModalDate(null)
            setInitialEdit(undefined)
          }}
        />
      )}

      {bulkOpen && (
        <BulkShiftSheet
          storeId={storeId}
          dates={[...selectedDates].sort()}
          isOwner={isOwner}
          onClose={() => setBulkOpen(false)}
          onCreated={endSelecting}
        />
      )}
    </div>
  )
}
