import { api } from '../lib/axios'

export interface Store {
  id: number
  name: string
  address: string | null
  phone: string | null
  defaultHourlyWage: number | null // 연동 승인으로 새로 만드는 근무자 프로필의 시급
  createdAt: string
}

export interface StoreInput {
  name: string
  address?: string | null
  phone?: string | null
  defaultHourlyWage?: number | null
}

// 매장 관리 (사장 전용)
export const storeApi = {
  get: (id: number): Promise<Store> => api.get(`/stores/${id}`).then((r) => r.data.data),

  create: (input: StoreInput): Promise<Store> => api.post('/stores', input).then((r) => r.data.data),

  update: (id: number, input: StoreInput): Promise<Store> =>
    api.put(`/stores/${id}`, input).then((r) => r.data.data),

  // 매장 완전 삭제 (매장 데이터 전부, 되돌릴 수 없음)
  remove: (id: number): Promise<void> => api.delete(`/stores/${id}`).then(() => undefined),
}
