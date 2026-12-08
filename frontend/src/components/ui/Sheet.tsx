import type { ReactNode } from 'react'
import { X } from 'lucide-react'

// 하단시트(모바일) / 가운데 모달(PC). 입력 폼용 공용 컨테이너
export default function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-surface p-4 sm:max-w-sm sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-content">{title}</h3>
          <button onClick={onClose} className="text-content-subtle hover:text-content" aria-label="닫기">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
