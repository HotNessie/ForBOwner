import { X } from 'lucide-react'
import { useToastStore } from '../../store/toastStore'

// 화면 상단 가운데 토스트 목록. 하단의 + 버튼·되돌리기 스낵바·탭과 겹치지 않게 위쪽에 둔다
export default function Toaster() {
  const { toasts, dismiss } = useToastStore()
  if (toasts.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={[
            'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg border px-4 py-2.5 text-sm shadow-lg',
            t.kind === 'error'
              ? 'border-danger/40 bg-surface-2 text-content'
              : 'border-success/40 bg-surface-2 text-content',
          ].join(' ')}
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${t.kind === 'error' ? 'bg-danger' : 'bg-success'}`} />
          <span className="min-w-0 flex-1 break-words">{t.message}</span>
          <button onClick={() => dismiss(t.id)} className="shrink-0 text-content-subtle hover:text-content" aria-label="닫기">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
