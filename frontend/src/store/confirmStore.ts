import { create } from 'zustand'

export interface ConfirmOptions {
  message: string
  title?: string
  confirmText?: string // 기본 "확인"
  cancelText?: string // 기본 "취소"
  danger?: boolean // 삭제·퇴직처럼 되돌리기 어려운 동작이면 확인 버튼을 빨간색으로
}

interface ConfirmState {
  // 열려 있는 대화상자 + 사용자의 선택을 돌려줄 resolve
  current: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null
}

export const useConfirmStore = create<ConfirmState>(() => ({ current: null }))

// window.confirm() 대체. 사용자가 고를 때까지 기다렸다가 true(확인)/false(취소)를 돌려준다
//   if (await confirmDialog({ message: '삭제할까요?', confirmText: '삭제', danger: true })) ...
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    // 이미 열린 대화상자가 있으면 취소로 닫고 새 것으로 교체
    useConfirmStore.getState().current?.resolve(false)
    useConfirmStore.setState({ current: { ...options, resolve } })
  })
}

// 대화상자 컴포넌트가 버튼을 눌렀을 때 호출
export function closeConfirm(ok: boolean) {
  useConfirmStore.getState().current?.resolve(ok)
  useConfirmStore.setState({ current: null })
}
