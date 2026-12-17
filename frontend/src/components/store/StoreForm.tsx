import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import Sheet from '../ui/Sheet'
import { storeApi, type Store } from '../../api/stores'
import { useStoreStore } from '../../store/storeStore'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

// 매장 정보 입력값 (입력칸은 문자열로 다루고 저장할 때 변환)
export type StoreForm = { name: string; address: string; phone: string; wage: string }
export const EMPTY_STORE: StoreForm = { name: '', address: '', phone: '', wage: '' }
export const toStoreInput = (f: StoreForm) => ({
  name: f.name.trim(),
  address: f.address.trim() || null,
  phone: f.phone.trim() || null,
  defaultHourlyWage: f.wage ? Number(f.wage) : null,
})

// 매장 이름/주소/전화/기본 시급 입력 묶음 (정보 수정·새 매장 공용)
export function StoreFields({ value, onChange }: { value: StoreForm; onChange: (v: StoreForm) => void }) {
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

// 새 매장 추가 창 (매장 설정의 "매장 없음" 화면, 더보기 > 매장 추가 공용)
//  추가하면 새 매장으로 바로 전환한다
export function NewStoreSheet({ onClose, onCreated }: { onClose: () => void; onCreated?: (store: Store) => void }) {
  const { fetchStores, selectStore } = useStoreStore()
  const [form, setForm] = useState(EMPTY_STORE)

  const createM = useMutation({
    mutationFn: () => storeApi.create(toStoreInput(form)),
    onSuccess: async (created) => {
      await fetchStores('OWNER')
      selectStore(created.id)
      onCreated?.(created)
      onClose()
    },
  })

  return (
    <Sheet title="새 매장 추가" onClose={onClose}>
      <StoreFields value={form} onChange={setForm} />
      <button
        onClick={() => createM.mutate()}
        disabled={!form.name.trim() || createM.isPending}
        className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
      >
        추가하기
      </button>
    </Sheet>
  )
}
