import { api } from '../lib/axios'

export type SwapType = 'SUBSTITUTE' | 'EXCHANGE'
export type SwapStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED'

export interface SwapRequest {
  id: number
  type: SwapType
  requesterEmployeeId: number
  requesterName: string
  targetEmployeeId: number
  targetName: string
  shiftId: number
  date: string
  shiftLabel: string // "오전 09:00~14:00"
  // 교대(EXCHANGE) 전용: 맞바꿀 상대 근무
  targetShiftId: number | null
  targetDate: string | null
  targetShiftLabel: string | null
  message: string | null
  status: SwapStatus
}

export interface SwapCreateInput {
  type: SwapType
  targetEmployeeId: number
  shiftId: number // 넘길 내 근무
  targetShiftId?: number // 교대(EXCHANGE) 전용: 맞바꿀 상대 근무
  message?: string
}

export const swapApi = {
  list: (storeId: number): Promise<SwapRequest[]> =>
    api.get(`/stores/${storeId}/swap-requests`).then((r) => r.data.data),

  create: (storeId: number, input: SwapCreateInput): Promise<SwapRequest> =>
    api.post(`/stores/${storeId}/swap-requests`, input).then((r) => r.data.data),

  accept: (storeId: number, id: number): Promise<SwapRequest> =>
    api.post(`/stores/${storeId}/swap-requests/${id}/accept`).then((r) => r.data.data),

  reject: (storeId: number, id: number): Promise<SwapRequest> =>
    api.post(`/stores/${storeId}/swap-requests/${id}/reject`).then((r) => r.data.data),

  // 철회: 내가 보낸 대기 중 요청을 삭제
  withdraw: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/swap-requests/${id}`).then(() => undefined),
}
