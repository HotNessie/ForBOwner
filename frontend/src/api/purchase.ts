import { api } from '../lib/axios'

export type PurchaseStatus = 'ORDERED' | 'RECEIVED'

// 발주 이력 (예측의 원천 시계열)
export interface PurchaseOrder {
  id: number
  inventoryItemId: number
  inventoryItemName: string
  supplier: string | null // 품목의 발주처
  unit: string | null
  quantity: number
  orderedDate: string
  receivedDate: string | null
  status: PurchaseStatus
  leadTimeDays: number | null // 발주~입고 일수 (입고 전이면 null)
  memo: string | null
}

export interface PurchaseOrderInput {
  inventoryItemId: number
  quantity: number
  orderedDate: string // "2026-09-28"
  memo?: string | null
}

// 품목별 발주 예측 (발주 이력 2건 이상인 품목만)
export interface Forecast {
  inventoryItemId: number
  itemName: string
  unit: string | null
  orderCount: number
  avgIntervalDays: number
  lastOrderedDate: string
  nextExpectedDate: string // 다음 발주 예상일 = 권장 발주일
  avgQuantity: number
}

export const purchaseApi = {
  list: (storeId: number, status?: PurchaseStatus): Promise<PurchaseOrder[]> =>
    api.get(`/stores/${storeId}/purchase-orders`, { params: { status } }).then((r) => r.data.data),

  create: (storeId: number, input: PurchaseOrderInput): Promise<PurchaseOrder> =>
    api.post(`/stores/${storeId}/purchase-orders`, input).then((r) => r.data.data),

  receive: (storeId: number, id: number, receivedDate: string): Promise<PurchaseOrder> =>
    api.patch(`/stores/${storeId}/purchase-orders/${id}/receive`, { receivedDate }).then((r) => r.data.data),

  cancelReceive: (storeId: number, id: number): Promise<PurchaseOrder> =>
    api.patch(`/stores/${storeId}/purchase-orders/${id}/cancel-receive`).then((r) => r.data.data),

  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/purchase-orders/${id}`).then(() => undefined),

  forecast: (storeId: number): Promise<Forecast[]> =>
    api.get(`/stores/${storeId}/purchase-orders/forecast`).then((r) => r.data.data),
}
