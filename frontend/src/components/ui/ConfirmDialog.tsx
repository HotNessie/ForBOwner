import { useEffect } from 'react'
import { useConfirmStore, closeConfirm } from '../../store/confirmStore'

// 앱 스타일 확인 대화상자 (window.confirm 대체). App에 한 번만 렌더
// 겹침 순서: 시트·모달(z-30) < 헤더 메뉴(z-50) < 확인 대화상자(z-55) < 토스트(z-60)
export default function ConfirmDialog() {
  const current = useConfirmStore((s) => s.current)

  // Esc = 취소
  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirm(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current])

  if (!current) return null

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/60" onClick={() => closeConfirm(false)} />
      <div
        role="alertdialog"
        aria-modal="true"
        className="relative w-full max-w-xs rounded-2xl border border-border bg-surface p-5 shadow-xl"
      >
        {current.title && <h3 className="mb-1 text-base font-semibold text-content">{current.title}</h3>}
        <p className="whitespace-pre-wrap break-words text-sm text-content">{current.message}</p>
        <div className="mt-5 flex gap-2">
          {/* 위험한 동작일수록 실수로 누르지 않게 취소에 포커스 */}
          <button
            autoFocus
            onClick={() => closeConfirm(false)}
            className="flex-1 rounded-lg border border-border py-2 text-sm text-content-muted hover:text-content"
          >
            {current.cancelText ?? '취소'}
          </button>
          <button
            onClick={() => closeConfirm(true)}
            className={[
              'flex-1 rounded-lg py-2 text-sm font-medium text-white',
              current.danger ? 'bg-danger hover:bg-danger/80' : 'bg-primary hover:bg-primary-hover',
            ].join(' ')}
          >
            {current.confirmText ?? '확인'}
          </button>
        </div>
      </div>
    </div>
  )
}
