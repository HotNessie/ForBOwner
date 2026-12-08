import { create } from 'zustand'
import { api } from '../lib/axios'

export interface StoreSummary {
  id: number
  name: string
}

interface StoreState {
  stores: StoreSummary[]
  currentStoreId: number | null
  loading: boolean
  // 역할에 따라 매장 목록을 불러온다 (사장=소유 매장, 근무자=연동 매장)
  fetchStores: (role: 'OWNER' | 'EMPLOYEE') => Promise<void>
  selectStore: (id: number) => void
  reset: () => void
}

const STORAGE_KEY = 'currentStoreId'

export const useStoreStore = create<StoreState>((set) => ({
  stores: [],
  currentStoreId: null,
  loading: false,

  fetchStores: async (role) => {
    set({ loading: true })
    let stores: StoreSummary[]
    if (role === 'OWNER') {
      const res = await api.get('/stores')
      stores = res.data.data.map((s: { id: number; name: string }) => ({ id: s.id, name: s.name }))
    } else {
      // 근무자는 연동(LINKED)된 매장만
      const res = await api.get('/me/profiles')
      stores = res.data.data
        .filter((p: { linkStatus: string }) => p.linkStatus === 'LINKED')
        .map((p: { storeId: number; storeName: string }) => ({ id: p.storeId, name: p.storeName }))
    }

    // 이전에 선택한 매장을 유지, 없으면 첫 매장
    const saved = Number(localStorage.getItem(STORAGE_KEY))
    const current = stores.some((s) => s.id === saved) ? saved : stores[0]?.id ?? null

    set({ stores, currentStoreId: current, loading: false })
  },

  selectStore: (id) => {
    localStorage.setItem(STORAGE_KEY, String(id))
    set({ currentStoreId: id })
  },

  reset: () => {
    localStorage.removeItem(STORAGE_KEY)
    set({ stores: [], currentStoreId: null })
  },
}))
