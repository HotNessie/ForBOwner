import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { storeApi } from '../api/stores'
import { partApi, type Part } from '../api/parts'
import { hhmm } from '../lib/date'
import Sheet from '../components/ui/Sheet'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

export default function SettingsPage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const { fetchStores, selectStore } = useStoreStore()
  const qc = useQueryClient()

  // ---- 매장 정보 ----
  const { data: store } = useQuery({
    queryKey: ['store', storeId],
    queryFn: () => storeApi.get(storeId!),
    enabled: !!storeId,
  })
  const [info, setInfo] = useState(EMPTY_STORE)
  // 서버 값이 오면 폼에 채움 (매장 전환 시에도 갱신)
  useEffect(() => {
    if (store)
      setInfo({
        name: store.name,
        address: store.address ?? '',
        phone: store.phone ?? '',
        wage: store.defaultHourlyWage != null ? String(store.defaultHourlyWage) : '',
      })
  }, [store])

  const saveInfoM = useMutation({
    mutationFn: () =>
      storeApi.update(storeId!, toStoreInput(info)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['store', storeId] })
      fetchStores('OWNER') // 헤더 매장명 갱신
    },
  })

  // ---- 파트 ----
  const { data: parts = [] } = useQuery({
    queryKey: ['parts', storeId],
    queryFn: () => partApi.list(storeId!),
    enabled: !!storeId,
  })
  const [partModal, setPartModal] = useState<{ edit: Part | null } | null>(null) // null=닫힘
  const [partForm, setPartForm] = useState({ name: '', startTime: '09:00', endTime: '14:00' })

  const refreshParts = () => {
    qc.invalidateQueries({ queryKey: ['parts', storeId] })
    qc.invalidateQueries({ queryKey: ['shifts'] }) // 파트를 지우면 근무의 파트 표시가 비워짐
  }

  const savePartM = useMutation({
    mutationFn: () => {
      const edit = partModal?.edit
      const input = {
        name: partForm.name.trim(),
        startTime: partForm.startTime,
        endTime: partForm.endTime,
        displayOrder: edit ? edit.displayOrder : parts.length, // 신규는 맨 뒤
      }
      return edit ? partApi.update(storeId!, edit.id, input) : partApi.create(storeId!, input)
    },
    onSuccess: () => {
      refreshParts()
      setPartModal(null)
    },
  })

  const deletePartM = useMutation({
    mutationFn: (id: number) => partApi.remove(storeId!, id),
    onSuccess: refreshParts,
  })

  const openPart = (edit: Part | null) => {
    setPartForm(
      edit
        ? { name: edit.name, startTime: hhmm(edit.startTime), endTime: hhmm(edit.endTime) }
        : { name: '', startTime: '09:00', endTime: '14:00' },
    )
    setPartModal({ edit })
  }

  // ---- 새 매장 ----
  const [newStoreOpen, setNewStoreOpen] = useState(false)
  const [newStore, setNewStore] = useState(EMPTY_STORE)

  const createStoreM = useMutation({
    mutationFn: () =>
      storeApi.create(toStoreInput(newStore)),
    onSuccess: async (created) => {
      await fetchStores('OWNER')
      selectStore(created.id) // 새 매장으로 전환
      setNewStoreOpen(false)
    },
  })

  const openNewStore = () => {
    setNewStore(EMPTY_STORE)
    setNewStoreOpen(true)
  }

  // 새 매장 모달 (매장 유무와 관계없이 사용)
  const newStoreModal = newStoreOpen && (
    <Sheet title="새 매장 추가" onClose={() => setNewStoreOpen(false)}>
      <StoreFields value={newStore} onChange={setNewStore} />
      <button
        onClick={() => createStoreM.mutate()}
        disabled={!newStore.name.trim() || createStoreM.isPending}
        className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
      >
        추가하기
      </button>
    </Sheet>
  )

  // 매장이 하나도 없으면 매장 추가만 안내
  if (!storeId) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="mb-3 text-sm text-content-muted">등록된 매장이 없습니다. 먼저 매장을 추가하세요.</p>
        <button
          onClick={openNewStore}
          className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <Plus size={16} /> 매장 추가
        </button>
        {newStoreModal}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* 매장 정보 */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <h3 className="mb-3 text-sm font-semibold text-content">매장 정보</h3>
        <StoreFields value={info} onChange={setInfo} />
        <button
          onClick={() => saveInfoM.mutate()}
          disabled={!info.name.trim() || saveInfoM.isPending}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          저장
        </button>
      </section>

      {/* 파트 관리 */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-content">파트 (근무 시간대)</h3>
          <button
            onClick={() => openPart(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs text-content-muted hover:text-content"
          >
            <Plus size={13} /> 파트 추가
          </button>
        </div>
        {parts.length === 0 ? (
          <p className="text-sm text-content-subtle">등록된 파트가 없습니다. 예: 오전 09:00~14:00</p>
        ) : (
          <ul className="space-y-1.5">
            {parts.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-surface-2 px-3 py-2"
              >
                <span className="text-sm text-content">{p.name}</span>
                <span className="text-xs text-content-muted">
                  {hhmm(p.startTime)}~{hhmm(p.endTime)}
                </span>
                <button
                  onClick={() => openPart(p)}
                  className="ml-auto text-content-subtle hover:text-content"
                  aria-label="파트 수정"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => deletePartM.mutate(p.id)}
                  className="text-content-subtle hover:text-danger"
                  aria-label="파트 삭제"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 매장 추가 */}
      <section className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-content">다른 매장</h3>
            <p className="text-xs text-content-muted">새 매장을 추가하면 헤더에서 전환할 수 있습니다.</p>
          </div>
          <button
            onClick={openNewStore}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs text-content-muted hover:text-content"
          >
            <Plus size={13} /> 매장 추가
          </button>
        </div>
      </section>

      {/* 파트 추가/수정 모달 */}
      {
        partModal && (
          <Sheet title={partModal.edit ? '파트 수정' : '파트 추가'} onClose={() => setPartModal(null)}>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-content-muted">이름</label>
                <input
                  value={partForm.name}
                  onChange={(e) => setPartForm((f) => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                  placeholder="오전 / 오후 / 마감 등"
                />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-content-muted">시작</label>
                  <input
                    type="time"
                    value={partForm.startTime}
                    onChange={(e) => setPartForm((f) => ({ ...f, startTime: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-content-muted">종료</label>
                  <input
                    type="time"
                    value={partForm.endTime}
                    onChange={(e) => setPartForm((f) => ({ ...f, endTime: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>
              <p className="text-xs text-content-subtle">종료가 시작보다 이르면 자정을 넘기는 근무로 계산됩니다.</p>
            </div>
            <button
              onClick={() => savePartM.mutate()}
              disabled={!partForm.name.trim() || savePartM.isPending}
              className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
            >
              {partModal.edit ? '저장하기' : '추가하기'}
            </button>
          </Sheet>
        )
      }

      {newStoreModal}
    </div >
  )
}

// 매장 정보 입력값 (입력칸은 문자열로 다루고 저장할 때 변환)
type StoreForm = { name: string; address: string; phone: string; wage: string }
const EMPTY_STORE: StoreForm = { name: '', address: '', phone: '', wage: '' }
const toStoreInput = (f: StoreForm) => ({
  name: f.name.trim(),
  address: f.address.trim() || null,
  phone: f.phone.trim() || null,
  defaultHourlyWage: f.wage ? Number(f.wage) : null,
})

// 매장 이름/주소/전화/기본 시급 입력 묶음 (정보 수정·새 매장 공용)
function StoreFields({ value, onChange }: { value: StoreForm; onChange: (v: StoreForm) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-sm text-content-muted">매장명</label>
        <input value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm text-content-muted">주소</label>
        <input
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm text-content-muted">전화번호</label>
        <input value={value.phone} onChange={(e) => onChange({ ...value, phone: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className="mb-1 block text-sm text-content-muted">기본 시급 (원)</label>
        <input
          type="number"
          value={value.wage}
          onChange={(e) => onChange({ ...value, wage: e.target.value })}
          className={inputClass}
          placeholder="10030"
        />
        <p className="mt-1 text-xs text-content-subtle">
          연동 요청을 승인하며 근무자 프로필을 새로 만들 때 이 시급으로 등록됩니다.
        </p>
      </div>
    </div>
  )
}
