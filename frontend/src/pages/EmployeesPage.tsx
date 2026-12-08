import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X, Pencil, Check } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { confirmDialog } from '../store/confirmStore'
import { employeeApi, joinRequestApi, type Employee, type JoinRequest, type LinkStatus } from '../api/employees'
import { meApi } from '../api/me'
import { storeApi } from '../api/stores'
import Sheet from '../components/ui/Sheet'
import { SHIFT_QUERY_KEYS } from '../api/shifts'
import { toISODate } from '../lib/date'

const LINK_META: Record<LinkStatus, { label: string; cls: string }> = {
  UNLINKED: { label: '미연동', cls: 'bg-surface-2 text-content-subtle' },
  LINKED: { label: '연동됨', cls: 'bg-success/20 text-success' },
}

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

export default function EmployeesPage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const qc = useQueryClient()

  const [showAll, setShowAll] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<number | null>(null) // null = 신규
  const [form, setForm] = useState({ name: '', phone: '', hourlyWage: '', position: '', hiredOn: '' })
  // 수정 중인 근무자의 원래 시급 (바뀌었는지 판단) + 새 시급 적용 시작일
  const [origWage, setOrigWage] = useState('')
  const [wageFrom, setWageFrom] = useState('')
  const wageChanged = editId != null && form.hourlyWage !== origWage

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees', storeId, showAll],
    queryFn: () => employeeApi.list(storeId!, showAll),
    enabled: !!storeId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['employees', storeId] })
  const saveM = useMutation({
    mutationFn: async () => {
      const input = {
        name: form.name.trim(),
        phone: form.phone.replace(/[^0-9]/g, '') || null, // 하이픈 등 제거, 숫자만
        hourlyWage: form.hourlyWage ? Number(form.hourlyWage) : null,
        position: form.position.trim() || null,
        hiredOn: form.hiredOn || null,
      }
      if (editId == null) {
        await employeeApi.create(storeId!, input)
      } else {
        await employeeApi.update(storeId!, editId, { ...input, wageEffectiveFrom: wageChanged ? wageFrom : null })
      }
    },
    onSuccess: () => {
      invalidate()
      // 시급이 바뀌면 근무별 급여·급여 합계도 달라짐
      SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      setModalOpen(false)
    },
  })

  const deactivateM = useMutation({
    mutationFn: (id: number) => employeeApi.deactivate(storeId!, id),
    onSuccess: invalidate,
  })
  const unlinkM = useMutation({
    mutationFn: (id: number) => employeeApi.unlink(storeId!, id),
    onSuccess: invalidate,
  })

  // ---- 연동 요청 (근무자가 매장을 검색해 보낸 요청) ----
  const { data: requests = [] } = useQuery({
    queryKey: ['joinRequests', storeId],
    queryFn: () => joinRequestApi.list(storeId!),
    enabled: !!storeId,
  })
  // 승인할 때 고를 수 있는 "미리 만든 프로필" = 재직 중 + 연동 안 됨
  const { data: activeEmployees = [] } = useQuery({
    queryKey: ['employees', storeId, false],
    queryFn: () => employeeApi.list(storeId!, false),
    enabled: !!storeId,
  })
  const unlinkedProfiles = activeEmployees.filter((e) => e.linkStatus === 'UNLINKED')
  // 새 프로필의 시급 안내용 매장 기본 시급
  const { data: store } = useQuery({
    queryKey: ['store', storeId],
    queryFn: () => storeApi.get(storeId!),
    enabled: !!storeId,
  })
  // 사장 본인 프로필 (연동 해제 버튼을 숨기려고)
  const { data: myProfiles = [] } = useQuery({ queryKey: ['myProfiles'], queryFn: () => meApi.profiles() })
  const ownerEmployeeId = myProfiles.find((p) => p.storeId === storeId)?.employeeId

  // 승인 모달: 어떤 요청을, 어느 프로필에 연결할지 (null = 새 프로필)
  const [approving, setApproving] = useState<JoinRequest | null>(null)
  const [targetId, setTargetId] = useState<number | null>(null)
  const refreshRequests = () => {
    qc.invalidateQueries({ queryKey: ['joinRequests', storeId] })
    invalidate()
    qc.invalidateQueries({ queryKey: ['members', storeId] })
  }
  const approveM = useMutation({
    mutationFn: () => joinRequestApi.approve(storeId!, approving!.id, targetId),
    onSuccess: () => {
      refreshRequests()
      setApproving(null)
    },
  })
  const rejectM = useMutation({
    mutationFn: (id: number) => joinRequestApi.reject(storeId!, id),
    onSuccess: refreshRequests,
  })
  const openApprove = (r: JoinRequest) => {
    // 이름이 같은 미연동 프로필이 있으면 그것을 먼저 골라 둠
    setTargetId(unlinkedProfiles.find((e) => e.name === r.name)?.id ?? null)
    setApproving(r)
  }

  if (!storeId) return <p className="text-content-muted">매장을 먼저 선택하세요.</p>

  const openCreate = () => {
    setEditId(null)
    setForm({ name: '', phone: '', hourlyWage: '', position: '', hiredOn: '' })
    setModalOpen(true)
  }
  const openEdit = (e: Employee) => {
    setEditId(e.id)
    setForm({
      name: e.name,
      phone: e.phone ?? '',
      hourlyWage: e.hourlyWage != null ? String(e.hourlyWage) : '',
      position: e.position ?? '',
      hiredOn: e.hiredOn ?? '',
    })
    setOrigWage(e.hourlyWage != null ? String(e.hourlyWage) : '')
    setWageFrom(toISODate(new Date()))
    setModalOpen(true)
  }

  const inputClass =
    'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

  return (
    <div className="mx-auto max-w-2xl">
      {/* 상단 바 */}
      <div className="mb-4 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-content-muted">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
            className="accent-primary"
          />
          퇴직자 포함
        </label>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <Plus size={16} /> 직원 추가
        </button>
      </div>

      {/* 연동 요청 (승인 대기) */}
      {requests.length > 0 && (
        <section className="mb-4 space-y-2">
          <p className="text-sm font-medium text-content-muted">연동 요청 {requests.length}건</p>
          {requests.map((r) => (
            <div key={r.id} className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-3 text-sm">
                <span className="font-medium text-content">{r.name}</span>
                <span className="text-xs text-content-muted">{r.email}</span>
                {r.phone && <span className="text-xs text-content-muted">{r.phone}</span>}
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => openApprove(r)}
                  className="inline-flex items-center gap-1 rounded-md bg-success/20 px-2.5 py-1 text-xs font-medium text-success hover:bg-success/30"
                >
                  <Check size={12} /> 승인
                </button>
                <button
                  onClick={async () => {
                    if (await confirmDialog({ message: `${r.name}님의 연동 요청을 거절할까요?`, confirmText: '거절', danger: true }))
                      rejectM.mutate(r.id)
                  }}
                  className="rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-danger"
                >
                  거절
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* 목록 */}
      {isLoading ? (
        <p className="text-content-muted">불러오는 중...</p>
      ) : employees.length === 0 ? (
        <p className="text-content-muted">등록된 직원이 없습니다.</p>
      ) : (
        <ul className="space-y-2">
          {employees.map((e) => {
            const meta = LINK_META[e.linkStatus]
            const inactive = e.status === 'INACTIVE'
            return (
              <li
                key={e.id}
                className={`rounded-lg border border-border bg-surface px-4 py-3 ${inactive ? 'opacity-50' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-sm font-medium text-content">{e.name}</span>
                  {e.position && <span className="shrink-0 text-xs text-content-muted">{e.position}</span>}
                  {inactive && (
                    <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 text-xs text-content-subtle">퇴직</span>
                  )}
                  <span className={`ml-auto shrink-0 rounded px-2 py-0.5 text-xs font-medium ${meta.cls}`}>{meta.label}</span>
                </div>

                <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-content-muted">
                  {e.hourlyWage != null && <span>시급 {won(e.hourlyWage)}</span>}
                  {e.phone && <span>{e.phone}</span>}
                  {e.hiredOn && <span>입사 {e.hiredOn}</span>}
                  {e.resignedOn && <span className="text-danger">퇴사 {e.resignedOn}</span>}
                </div>

                {/* 액션 */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {!inactive && (
                    <>
                      <button
                        onClick={() => openEdit(e)}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-content"
                      >
                        <Pencil size={12} /> 수정
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await confirmDialog({
                            message: `${e.name}님을 퇴직 처리할까요?\n오늘이 퇴사일로 기록되고, 내일부터의 예정 근무가 삭제됩니다. 지난 근무 기록은 남습니다.`,
                            confirmText: '퇴직 처리',
                            danger: true,
                          })
                          if (ok) deactivateM.mutate(e.id)
                        }}
                        className="rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-danger"
                      >
                        퇴직
                      </button>
                    </>
                  )}
                  {e.linkStatus === 'LINKED' && e.id !== ownerEmployeeId && (
                    <button
                      onClick={async () => {
                        const ok = await confirmDialog({
                          message: `${e.name}님의 계정 연동을 해제할까요?\n이 계정으로는 더 이상 매장에 접근할 수 없습니다. 프로필과 근무 기록은 남습니다.`,
                          confirmText: '연동 해제',
                          danger: true,
                        })
                        if (ok) unlinkM.mutate(e.id)
                      }}
                      className="rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-danger"
                    >
                      연동 해제
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* 추가/수정 모달 */}
      {modalOpen && (
        <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setModalOpen(false)} />
          <div className="relative z-10 w-full rounded-t-2xl border border-border bg-surface p-4 sm:max-w-sm sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-content">{editId == null ? '직원 추가' : '직원 수정'}</h3>
              <button onClick={() => setModalOpen(false)} className="text-content-subtle hover:text-content" aria-label="닫기">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-content-muted">이름</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                  placeholder="이름"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">
                  전화번호
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className={inputClass}
                  placeholder="- 없이 숫자만 입력"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">시급 (원)</label>
                <input
                  type="number"
                  value={form.hourlyWage}
                  onChange={(e) => setForm((f) => ({ ...f, hourlyWage: e.target.value }))}
                  className={inputClass}
                  placeholder="10030"
                />
                {/* 시급을 바꾸면 언제부터 적용할지 고름. 이 날짜 이전 근무는 원래 시급으로 계산 */}
                {wageChanged && (
                  <div className="mt-2">
                    <label className="mb-1 block text-xs text-content-muted">새 시급 적용 시작일</label>
                    <input
                      type="date"
                      value={wageFrom}
                      onChange={(e) => setWageFrom(e.target.value)}
                      className={inputClass}
                    />
                    <p className="mt-1 text-xs text-content-subtle">
                      이 날짜부터의 근무에 새 시급이 적용됩니다. 이전 근무는 원래 시급으로 계산됩니다.
                    </p>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">파트/직책</label>
                <input
                  value={form.position}
                  onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
                  className={inputClass}
                  placeholder="홀 / 주방 등"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">
                  입사일 {editId == null && <span className="text-content-subtle">(비우면 오늘)</span>}
                </label>
                <input
                  type="date"
                  value={form.hiredOn}
                  onChange={(e) => setForm((f) => ({ ...f, hiredOn: e.target.value }))}
                  className={inputClass}
                />
              </div>

            </div>

            <button
              onClick={() => saveM.mutate()}
              disabled={!form.name.trim() || (wageChanged && !wageFrom) || saveM.isPending}
              className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
            >
              {editId == null ? '추가하기' : '저장하기'}
            </button>
          </div>
        </div>
      )}

      {/* 연동 승인: 미리 만든 프로필에 연결하거나 새 프로필로 등록 */}
      {approving && (
        <Sheet title={`${approving.name}님 연동 승인`} onClose={() => setApproving(null)}>
          <p className="mb-2 text-sm text-content-muted">어느 프로필에 연결할까요?</p>
          <div className="space-y-1.5">
            <button
              onClick={() => setTargetId(null)}
              className={optionClass(targetId === null)}
            >
              <span className="block text-sm text-content">새 프로필로 등록</span>
              <span className="block text-xs text-content-muted">
                이름 {approving.name} · 시급{' '}
                {store?.defaultHourlyWage != null ? won(store.defaultHourlyWage) : '미입력'} (매장 기본 시급) · 입사 오늘
              </span>
            </button>
            {unlinkedProfiles.map((e) => (
              <button key={e.id} onClick={() => setTargetId(e.id)} className={optionClass(targetId === e.id)}>
                <span className="block text-sm text-content">{e.name} 프로필에 연결</span>
                <span className="block text-xs text-content-muted">
                  {[e.position, e.hourlyWage != null ? `시급 ${won(e.hourlyWage)}` : null, e.hiredOn && `입사 ${e.hiredOn}`]
                    .filter(Boolean)
                    .join(' · ') || '미리 만든 프로필'}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-content-subtle">
            미리 만들어 둔 프로필에 연결하면 그 프로필의 근무와 시급을 그대로 씁니다. 정보는 나중에 수정할 수 있습니다.
          </p>
          <button
            onClick={() => approveM.mutate()}
            disabled={approveM.isPending}
            className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            승인
          </button>
        </Sheet>
      )}
    </div>
  )
}

// 승인 모달의 선택지 스타일
const optionClass = (on: boolean) =>
  [
    'w-full rounded-lg border px-3 py-2 text-left transition-colors',
    on ? 'border-primary bg-primary/15' : 'border-border hover:bg-surface-2',
  ].join(' ')
