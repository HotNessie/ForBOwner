import { useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2, Check, X, ChevronLeft } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { prepListApi, type Priority, type PrepList } from '../api/preplist'
import { memberApi } from '../api/members'
import { toISODate } from '../lib/date'
import Fab from '../components/ui/Fab'

// 우선순위별 표시 정보 (라벨 + 뱃지 색) + 정렬 순서
const PRIORITY_META: Record<Priority, { label: string; cls: string; order: number }> = {
  HIGH: { label: '긴급', cls: 'bg-danger/20 text-danger', order: 0 },
  MEDIUM: { label: '보통', cls: 'bg-accent/20 text-accent', order: 1 },
  LOW: { label: '나중', cls: 'bg-surface-2 text-content-muted', order: 2 },
}

const PRIORITY_ORDER: Priority[] = ['HIGH', 'MEDIUM', 'LOW']

// 되돌리기 스낵바가 다루는 최근 동작 (완료 / 삭제)
type UndoState = { kind: 'complete' | 'delete'; id: number; title: string }

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']

// "2026-10-01" → 로컬 Date (new Date("yyyy-mm-dd")는 UTC로 해석돼 하루 밀릴 수 있어 직접 생성)
const parseISO = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
const addDays = (iso: string, n: number) => {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

export default function PrepListPage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const qc = useQueryClient()
  const today = toISODate(new Date())
  const tomorrow = addDays(today, 1)

  // 등록·수정 시트(아래에서 올라오는 입력창) 상태 + 입력값. editTarget이 있으면 수정 모드
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<PrepList | null>(null)
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('MEDIUM')
  const [dueDate, setDueDate] = useState(today)
  const [assigneeId, setAssigneeId] = useState<number | null>(null)

  // 날짜 칩 필터 (null = 전체)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  // 방금 완료해서 잠시 화면에 남겨둘 항목 id들 (이후 서서히 사라짐)
  const [recentDone, setRecentDone] = useState<Set<number>>(new Set())
  // 페이드아웃 중인 항목 id들 (opacity 0으로 전환)
  const [hiding, setHiding] = useState<Set<number>>(new Set())
  // 삭제 예약된 항목 id들 (목록에서 숨김. 되돌리기 안 하면 잠시 뒤 실제 서버 삭제)
  const [pendingDelete, setPendingDelete] = useState<Set<number>>(new Set())

  // 하단 되돌리기 스낵바 대상 (10초간)
  const [undo, setUndo] = useState<UndoState | null>(null)
  // 스낵바 자동 닫힘 타이머 (하나만 유지)
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 삭제 커밋 타이머 (항목별로 따로 관리 — 스낵바가 바뀌어도 각 삭제가 제대로 실행됨)
  const deleteTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['preplists', storeId],
    queryFn: () => prepListApi.list(storeId!),
    enabled: !!storeId,
  })

  // 담당자 선택용 매장 멤버 (재직 중인 근무자)
  const { data: members = [] } = useQuery({
    queryKey: ['members', storeId],
    queryFn: () => memberApi.list(storeId!),
    enabled: !!storeId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['preplists', storeId] })

  // 항목의 할 날짜. 날짜가 없거나 이미 지났는데 아직 이월 전이면(자정 직후 등) 오늘로 취급
  const dateOf = (item: PrepList) => (!item.dueDate || item.dueDate < today ? today : item.dueDate)

  // 등록 또는 수정 (담당자 미선택 = null)
  const saveM = useMutation({
    mutationFn: () => {
      const input = { title: title.trim(), priority, dueDate, assignedToEmployeeId: assigneeId }
      return editTarget ? prepListApi.update(storeId!, editTarget.id, input) : prepListApi.create(storeId!, input)
    },
    onSuccess: () => {
      setSheetOpen(false)
      invalidate()
    },
  })
  const toggleM = useMutation({
    mutationFn: (id: number) => prepListApi.toggle(storeId!, id),
    onSuccess: invalidate,
  })
  const removeM = useMutation({
    mutationFn: (id: number) => prepListApi.remove(storeId!, id),
    onSuccess: invalidate,
  })

  if (!storeId) {
    return <p className="text-content-muted">매장을 먼저 선택하세요.</p>
  }

  const handleSave = () => {
    if (title.trim() && dueDate) saveM.mutate()
  }

  const openAdd = () => {
    setEditTarget(null)
    setTitle('')
    setPriority('MEDIUM')
    setDueDate(today)
    setAssigneeId(null)
    setSheetOpen(true)
  }
  const openEdit = (item: PrepList) => {
    setEditTarget(item)
    setTitle(item.title)
    setPriority(item.priority)
    setDueDate(dateOf(item))
    setAssigneeId(item.assignedToEmployeeId)
    setSheetOpen(true)
  }

  // Set에서 특정 id를 뺀 새 Set
  const withoutId = (set: Set<number>, id: number) => {
    const next = new Set(set)
    next.delete(id)
    return next
  }

  // 스낵바 띄우기 + 10초 뒤 자동 닫힘 (이전 스낵바 타이머는 취소)
  const showUndo = (state: UndoState) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndo(state)
    undoTimerRef.current = setTimeout(() => setUndo(null), 10000)
  }

  // 완료 처리: 서버 토글 → 3초 뒤 서서히 사라짐 + 되돌리기 스낵바
  const completeItem = (item: PrepList) => {
    toggleM.mutate(item.id)

    setRecentDone((prev) => new Set(prev).add(item.id))
    setTimeout(() => {
      // 페이드아웃 시작(opacity 0), 0.6초 뒤 목록에서 제거
      setHiding((prev) => new Set(prev).add(item.id))
      setTimeout(() => {
        setRecentDone((prev) => withoutId(prev, item.id))
        setHiding((prev) => withoutId(prev, item.id))
      }, 600)
    }, 3000)

    showUndo({ kind: 'complete', id: item.id, title: item.title })
  }

  // 삭제 처리: 즉시 지우지 않고 숨김 + 10초 뒤 실제 서버 삭제 예약 (되돌리기로 취소 가능)
  const deleteItem = (item: PrepList) => {
    setPendingDelete((prev) => new Set(prev).add(item.id))

    const timer = setTimeout(() => {
      removeM.mutate(item.id)
      setPendingDelete((prev) => withoutId(prev, item.id))
      deleteTimersRef.current.delete(item.id)
    }, 10000)
    deleteTimersRef.current.set(item.id, timer)

    showUndo({ kind: 'delete', id: item.id, title: item.title })
  }

  // 되돌리기: 최근 동작(완료/삭제)을 취소
  const handleUndo = () => {
    if (!undo) return
    if (undo.kind === 'complete') {
      toggleM.mutate(undo.id) // 다시 미완료로
      setRecentDone((prev) => withoutId(prev, undo.id))
      setHiding((prev) => withoutId(prev, undo.id))
    } else {
      // 예약된 서버 삭제 취소 + 목록 복원
      const timer = deleteTimersRef.current.get(undo.id)
      if (timer) {
        clearTimeout(timer)
        deleteTimersRef.current.delete(undo.id)
      }
      setPendingDelete((prev) => withoutId(prev, undo.id))
    }
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndo(null)
  }

  // 스낵바 닫기(X): 되돌리지 않고 스낵바만 닫음 (완료/삭제는 그대로 확정)
  const dismissUndo = () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndo(null)
  }

  // 화면에 남는 항목: 삭제 예약·완료(방금 완료 제외) 숨김
  const base = items
    .filter((item) => !pendingDelete.has(item.id))
    .filter((item) => !item.completed || recentDone.has(item.id))

  // 날짜 칩 후보: 할 일이 있는 날짜들 (날짜순)
  const dates = [...new Set(base.map(dateOf))].sort()
  // 고른 날짜의 할 일이 모두 끝나 칩이 사라지면 전체로 돌아감
  const activeDate = selectedDate && dates.includes(selectedDate) ? selectedDate : null

  // 날짜 필터 → 날짜순, 같은 날은 긴급>보통>나중
  const visible = base
    .filter((item) => !activeDate || dateOf(item) === activeDate)
    .sort(
      (a, b) =>
        dateOf(a).localeCompare(dateOf(b)) || PRIORITY_META[a.priority].order - PRIORITY_META[b.priority].order,
    )

  // 날짜별로 묶기 (visible이 날짜순이라 순서 유지됨)
  const groups: [string, PrepList[]][] = []
  for (const item of visible) {
    const d = dateOf(item)
    const last = groups[groups.length - 1]
    if (last && last[0] === d) last[1].push(item)
    else groups.push([d, [item]])
  }

  // 구분선 라벨: "오늘 · 10/1 (수)", "내일 · 10/2 (목)", "10/5 (일)"
  const dayLabel = (iso: string) => {
    const d = parseISO(iso)
    const md = `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAY[d.getDay()]})`
    if (iso === today) return `오늘 · ${md}`
    if (iso === tomorrow) return `내일 · ${md}`
    return md
  }

  // 칩 라벨: "오늘", "내일", "10/5 (일)"
  const chipLabel = (iso: string) => {
    if (iso === today) return '오늘'
    if (iso === tomorrow) return '내일'
    const d = parseISO(iso)
    return `${d.getMonth() + 1}/${d.getDate()} (${WEEKDAY[d.getDay()]})`
  }

  const chipClass = (active: boolean) =>
    [
      'shrink-0 rounded-lg border px-3 py-1 text-xs transition-colors',
      active ? 'border-primary bg-primary text-white' : 'border-border text-content-muted hover:text-content',
    ].join(' ')

  return (
    <div className="max-w-2xl">
      <h2 className="mb-4 text-2xl font-semibold py-1 text-content-muted">준비 리스트</h2>

      {/* 날짜 칩 필터: 전체 + 할 일이 있는 날짜들 */}
      {dates.length > 0 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setSelectedDate(null)} className={chipClass(activeDate === null)}>
            전체
          </button>
          {dates.map((d) => (
            <button key={d} onClick={() => setSelectedDate(d)} className={chipClass(activeDate === d)}>
              {chipLabel(d)}
            </button>
          ))}
        </div>
      )}

      {/* 목록 (날짜별 구분선) */}
      {isLoading ? (
        <p className="text-content-muted">불러오는 중...</p>
      ) : groups.length === 0 ? (
        <p className="text-content-muted">할 일이 없습니다.</p>
      ) : (
        <div className="space-y-4">
          {groups.map(([date, list]) => (
            <div key={date}>
              <p className="mb-1.5 border-b border-border pb-1 text-xs font-medium text-content-muted">
                {dayLabel(date)} · {list.length}건
              </p>
              <ul className="space-y-2">
                {list.map((item) => {
                  const meta = PRIORITY_META[item.priority]
                  const done = item.completed
                  const isHiding = hiding.has(item.id)
                  return (
                    <li
                      key={item.id}
                      className={[
                        'flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 transition-all duration-500',
                        isHiding ? 'opacity-0' : done ? 'opacity-50' : '',
                      ].join(' ')}
                    >
                      {/* 완료 체크박스 (미완료일 때만 완료 처리) */}
                      <button
                        onClick={() => !done && completeItem(item)}
                        className={[
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded border',
                          done ? 'border-primary bg-primary text-white' : 'border-border',
                        ].join(' ')}
                      >
                        {done && <Check size={14} />}
                      </button>

                      {/* 제목을 누르면 수정 (완료 처리된 항목은 수정 안 함). 담당자가 있으면 제목 아래에 표시 */}
                      <button onClick={() => !done && openEdit(item)} className="min-w-0 flex-1 text-left">
                        <span
                          className={`block break-words text-sm ${done ? 'text-content-subtle line-through' : 'text-content'}`}
                        >
                          {item.title}
                        </span>
                        {item.assignedToEmployeeName && (
                          <span className="mt-0.5 block text-xs text-content-subtle">
                            담당 {item.assignedToEmployeeName}
                          </span>
                        )}
                      </button>

                      <span className={`rounded px-2 py-0.5 text-xs font-medium ${meta.cls}`}>{meta.label}</span>

                      <button onClick={() => deleteItem(item)} className="text-content-subtle hover:text-danger">
                        <Trash2 size={16} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* 우측 하단 + 버튼 (등록 시트 열기) */}
      <Fab onClick={openAdd} label="할 일 추가" />

      {/* 등록 시트: 아래에서 올라와 화면을 가득 채움 (별도 페이지 아님) */}
      <div
        className={[
          'fixed inset-0 z-30 flex flex-col bg-bg transition-transform duration-300 ease-out',
          sheetOpen ? 'translate-y-0' : 'translate-y-full',
        ].join(' ')}
      >
        {/* 상단 바: 왼쪽 뒤로가기 / 오른쪽 등록하기 */}
        <div className="flex items-center justify-between border-b border-border px-4 h-16">
          <button
            onClick={() => setSheetOpen(false)}
            className="inline-flex items-center gap-1 text-content-muted hover:text-content"
          >
            <ChevronLeft size={22} />
            <span className="text-sm">뒤로</span>
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim() || !dueDate || saveM.isPending}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
          >
            {editTarget ? '저장하기' : '등록하기'}
          </button>
        </div>

        {/* 입력 영역 */}
        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {/* 할 일 텍스트 */}
          <textarea
            autoFocus={sheetOpen}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="할 일을 입력하세요"
            rows={3}
            className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-3 text-base text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
          />

          {/* 부수 정보: 긴급도 */}
          <div>
            <p className="mb-2 text-sm font-medium text-content-muted">긴급도</p>
            <div className="flex gap-2">
              {PRIORITY_ORDER.map((p) => {
                const meta = PRIORITY_META[p]
                const active = priority === p
                return (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={[
                      'flex-1 rounded-lg border py-2 text-sm font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-surface text-content-muted hover:text-content',
                    ].join(' ')}
                  >
                    {meta.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 부수 정보: 할 날짜 (오늘·내일 빠른 선택 + 날짜 직접 선택) */}
          <div>
            <p className="mb-2 text-sm font-medium text-content-muted">할 날짜</p>
            <div className="flex gap-2">
              {(
                [
                  [today, '오늘'],
                  [tomorrow, '내일'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  onClick={() => setDueDate(value)}
                  className={[
                    'flex-1 rounded-lg border py-2 text-sm font-medium transition-colors',
                    dueDate === value
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-surface text-content-muted hover:text-content',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
              <input
                type="date"
                value={dueDate}
                min={today}
                onChange={(e) => setDueDate(e.target.value)}
                className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* 부수 정보: 담당자 (선택 안 함 가능, 다시 누르면 해제) */}
          {members.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-content-muted">담당자</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setAssigneeId(null)}
                  className={[
                    'rounded-lg border px-3 py-1.5 text-sm transition-colors',
                    assigneeId === null
                      ? 'border-primary bg-primary text-white'
                      : 'border-border bg-surface text-content-muted hover:text-content',
                  ].join(' ')}
                >
                  없음
                </button>
                {members.map((m) => (
                  <button
                    key={m.employeeId}
                    onClick={() => setAssigneeId(assigneeId === m.employeeId ? null : m.employeeId)}
                    className={[
                      'rounded-lg border px-3 py-1.5 text-sm transition-colors',
                      assigneeId === m.employeeId
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-surface text-content-muted hover:text-content',
                    ].join(' ')}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 되돌리기 스낵바 (완료/삭제 후 10초) */}
      {undo && (
        <div className="fixed bottom-20 left-4 z-20 w-2/3 max-w-sm lg:bottom-6">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 px-4 py-2.5 shadow-lg">
            {/* 메시지: 왼쪽 정렬. 제목이 길면 제목만 잘리고(…) 상태 단어는 유지 */}
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="min-w-0 truncate text-sm text-content">{undo.title}</span>
              <span className="shrink-0 text-sm text-content">
                {undo.kind === 'complete' ? '완료' : '삭제'}
              </span>
            </div>
            {/* 실행취소 */}
            <button
              onClick={handleUndo}
              className="shrink-0 whitespace-nowrap text-sm font-medium text-content-muted hover:text-content"
            >
              실행취소
            </button>
            {/* 닫기 */}
            <button
              onClick={dismissUndo}
              className="shrink-0 text-content-subtle hover:text-content"
              aria-label="닫기"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
