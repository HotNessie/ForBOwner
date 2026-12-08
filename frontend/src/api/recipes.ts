import { api } from '../lib/axios'

export type RecipeType = 'RECIPE' | 'MANUAL'

export interface Recipe {
  id: number
  title: string
  content: string
  imageUrls: string[] // 업로드 기능은 아직 없음 — 있으면 표시만
  category: string | null
  type: RecipeType
  shareCode: string | null // 공유 코드 (발급 안 했으면 null)
  shareCodeExpiresAt: string | null // 발급 후 3일
  updatedAt: string
}

export interface RecipeInput {
  title: string
  content: string
  category?: string | null
  type: RecipeType
  // imageUrls는 보내지 않음 → 서버가 기존 값 유지
}

export const recipeApi = {
  list: (storeId: number): Promise<Recipe[]> =>
    api.get(`/stores/${storeId}/recipes`).then((r) => r.data.data),

  create: (storeId: number, input: RecipeInput): Promise<Recipe> =>
    api.post(`/stores/${storeId}/recipes`, input).then((r) => r.data.data),

  update: (storeId: number, id: number, input: RecipeInput): Promise<Recipe> =>
    api.put(`/stores/${storeId}/recipes/${id}`, input).then((r) => r.data.data),

  // 아래는 사장 전용
  remove: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/recipes/${id}`).then(() => undefined),

  share: (storeId: number, id: number): Promise<Recipe> =>
    api.post(`/stores/${storeId}/recipes/${id}/share`).then((r) => r.data.data),

  importByCode: (storeId: number, shareCode: string): Promise<Recipe> =>
    api.post(`/stores/${storeId}/recipes/import`, { shareCode }).then((r) => r.data.data),
}
