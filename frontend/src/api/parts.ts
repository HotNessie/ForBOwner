import { api } from '../lib/axios'

// 매장 파트(시간대 구분). 근무를 만들 때 시간이 채워지는 프리셋 + 근무자 분류(달력 색)
export interface Part {
  id: number
  name: string
  startTime: string
  endTime: string
  displayOrder: number
}

export interface PartInput {
  name: string
  startTime: string // "09:00"
  endTime: string
  displayOrder?: number
}

export const partApi = {
  list: (storeId: number): Promise<Part[]> =>
    api.get(`/stores/${storeId}/parts`).then((r) => r.data.data),

  create: (storeId: number, input: PartInput): Promise<Part> =>
    api.post(`/stores/${storeId}/parts`, input).then((r) => r.data.data),

  update: (storeId: number, id: number, input: PartInput): Promise<Part> =>
    api.put(`/stores/${storeId}/parts/${id}`, input).then((r) => r.data.data),

  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/parts/${id}`).then(() => undefined),
}
