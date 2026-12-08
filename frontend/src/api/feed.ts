import { api } from '../lib/axios'

export type FeedType = 'NOTICE' | 'CHAT' | 'SYSTEM'

// 매장 활동 피드 항목 (공지/채팅/시스템 이벤트)
export interface FeedItem {
  id: number
  type: FeedType
  systemEventType: string | null // SYSTEM일 때만
  authorId: number | null
  authorName: string | null
  content: string
  createdAt: string
}

export const feedApi = {
  list: (storeId: number, beforeId?: number, size = 30): Promise<FeedItem[]> =>
    api.get(`/stores/${storeId}/feed`, { params: { beforeId, size } }).then((r) => r.data.data),

  writeNotice: (storeId: number, content: string): Promise<FeedItem> =>
    api.post(`/stores/${storeId}/feed/notices`, { content }).then((r) => r.data.data),

  writeChat: (storeId: number, content: string): Promise<FeedItem> =>
    api.post(`/stores/${storeId}/feed/chats`, { content }).then((r) => r.data.data),
}
