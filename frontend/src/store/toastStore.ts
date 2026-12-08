import { create } from 'zustand'

export type ToastKind = 'error' | 'success'

interface Toast {
  id: number
  message: string
  kind: ToastKind
}

interface ToastState {
  toasts: Toast[]
  show: (message: string, kind?: ToastKind) => void
  dismiss: (id: number) => void
}

let nextId = 1

// 화면 상단에 잠깐 떴다 사라지는 알림. alert() 대체
export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  show: (message, kind = 'error') => {
    const id = nextId++
    set((s) => ({ toasts: [...s.toasts, { id, message, kind }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3500)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

// 컴포넌트 밖(QueryClient 전역 처리기 등)에서도 쓸 수 있는 단축 함수
export const toast = (message: string, kind: ToastKind = 'error') => useToastStore.getState().show(message, kind)
