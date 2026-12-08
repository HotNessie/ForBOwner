import { api } from '../lib/axios'

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW'

// 서버의 PrepListResponse와 대응
export interface PrepList {
  id: number
  title: string
  completed: boolean
  completedAt: string | null
  completedByName: string | null
  dueDate: string | null
  priority: Priority
  assignedToEmployeeId: number | null
  assignedToEmployeeName: string | null
  createdAt: string
}

// 등록/수정 시 보낼 값
export interface PrepListInput {
  title: string
  dueDate?: string | null
  priority?: Priority
  assignedToEmployeeId?: number | null
}

// 준비 리스트 관련 서버 호출 모음 (응답은 { success, data } 래핑이라 .data.data)
export const prepListApi = {
  list: (storeId: number): Promise<PrepList[]> =>
    api.get(`/stores/${storeId}/preplists`).then((r) => r.data.data),

  create: (storeId: number, input: PrepListInput): Promise<PrepList> =>
    api.post(`/stores/${storeId}/preplists`, input).then((r) => r.data.data),

  update: (storeId: number, id: number, input: PrepListInput): Promise<PrepList> =>
    api.put(`/stores/${storeId}/preplists/${id}`, input).then((r) => r.data.data),

  toggle: (storeId: number, id: number): Promise<PrepList> =>
    api.patch(`/stores/${storeId}/preplists/${id}/toggle`).then((r) => r.data.data),

  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/preplists/${id}`).then(() => undefined),
}
