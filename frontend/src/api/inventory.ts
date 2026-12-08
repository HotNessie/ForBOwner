import { api } from '../lib/axios'

export type InventoryMode = 'SIMPLE' | 'DETAIL'

// 발주 대상 품목. quantity(보유량)는 사용자 입력을 받지 않는 내부 데이터 — 추후 보유량 예측용, 화면에서 다루지 않음
export interface InventoryItem {
  id: number
  name: string
  mode: InventoryMode
  category: string | null
  supplier: string | null // 발주처
  unit: string | null // 단위 (kg, 개, 박스)
  quantity: number | null
  memo: string | null
  aliases: { id: number; alias: string }[] // 발주 입력명 → 이 품목으로 연결된 별칭
}

// 이름 비교 규칙 (백엔드 InventoryItemAlias.normalize와 동일해야 함): 공백 무시, 대소문자 무시
export const normalizeName = (s: string) => s.replace(/\s+/g, '').toLowerCase()

// 입력한 이름과 일치하는 품목 (품목명 또는 별칭)
export const findItemByName = (items: InventoryItem[], name: string) => {
  const n = normalizeName(name)
  if (!n) return undefined
  return items.find((i) => normalizeName(i.name) === n || i.aliases.some((a) => normalizeName(a.alias) === n))
}

export interface InventoryItemInput {
  name: string
  category?: string | null
  supplier?: string | null
  unit?: string | null
  memo?: string | null
}

export const inventoryApi = {
  list: (storeId: number): Promise<InventoryItem[]> =>
    api.get(`/stores/${storeId}/inventory`).then((r) => r.data.data),

  // 상세 단건 등록
  create: (storeId: number, input: InventoryItemInput): Promise<InventoryItem> =>
    api.post(`/stores/${storeId}/inventory`, input).then((r) => r.data.data),

  // 간편 일괄 등록 (쉼표·줄바꿈 구분 텍스트)
  createBulk: (storeId: number, rawText: string): Promise<InventoryItem[]> =>
    api.post(`/stores/${storeId}/inventory/bulk`, { rawText }).then((r) => r.data.data),

  update: (storeId: number, id: number, input: InventoryItemInput): Promise<InventoryItem> =>
    api.put(`/stores/${storeId}/inventory/${id}`, input).then((r) => r.data.data),

  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/inventory/${id}`).then(() => undefined),

  // 별칭 연결 / 해제
  addAlias: (storeId: number, id: number, alias: string): Promise<InventoryItem> =>
    api.post(`/stores/${storeId}/inventory/${id}/aliases`, { alias }).then((r) => r.data.data),

  removeAlias: (storeId: number, id: number, aliasId: number): Promise<InventoryItem> =>
    api.delete(`/stores/${storeId}/inventory/${id}/aliases/${aliasId}`).then((r) => r.data.data),
}
