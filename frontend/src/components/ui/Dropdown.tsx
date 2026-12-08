import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, type LucideIcon } from 'lucide-react'

export interface DropdownOption {
  value: string | number
  label: string
}

interface DropdownProps {
  value: string | number | null
  options: DropdownOption[]
  onChange: (value: string | number) => void
  leftIcon?: LucideIcon // trigger 왼쪽 아이콘 (선택)
  placeholder?: string
  align?: 'left' | 'right' // 메뉴가 trigger 기준 어느 쪽에 정렬될지
  size?: 'sm' | 'md' // sm: 일반 필터용, md: 헤더 매장명처럼 크게
}

// 재사용 드롭다운.
// 메뉴는 document.body로 포털 렌더 + fixed 위치 → overflow 컨테이너(모달 등)에 갇히지 않음.
// 아래 공간이 부족하면 위로 열리고, 목록이 길면 메뉴 안에서만 스크롤된다.
export default function Dropdown({
  value,
  options,
  onChange,
  leftIcon: LeftIcon,
  placeholder = '선택',
  align = 'left',
  size = 'sm',
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)

  // 열릴 때 트리거 위치 측정. 리사이즈 시 갱신, 바깥 스크롤 시 위치가 틀어지므로 닫음
  // (단, 메뉴 내부 스크롤은 제외 — 목록이 길어 메뉴 안에서 스크롤할 때 닫히면 안 됨)
  useLayoutEffect(() => {
    if (!open) return
    const measure = () => setRect(triggerRef.current?.getBoundingClientRect() ?? null)
    measure()
    const onScroll = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      setOpen(false)
    }
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  const selected = options.find((o) => o.value === value)
  const labelCls = size === 'md' ? 'text-base font-semibold' : 'text-sm font-medium'

  // 포털 메뉴 위치/높이 계산 (아래 공간 부족하면 위로)
  const menu =
    open && rect
      ? (() => {
          const margin = 8
          const spaceBelow = window.innerHeight - rect.bottom - margin
          const spaceAbove = rect.top - margin
          const openUp = spaceBelow < 200 && spaceAbove > spaceBelow
          const style: React.CSSProperties = {
            position: 'fixed',
            minWidth: rect.width,
            maxHeight: openUp ? spaceAbove : spaceBelow,
            ...(align === 'right'
              ? { right: window.innerWidth - rect.right }
              : { left: rect.left }),
            ...(openUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
          }
          return createPortal(
            <>
              {/* 바깥 클릭 닫기 */}
              <button className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-hidden />
              <ul
                ref={menuRef}
                style={style}
                className="z-50 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface shadow-lg"
              >
                {options.map((o) => {
                  const active = o.value === value
                  return (
                    <li key={o.value}>
                      <button
                        onClick={() => {
                          onChange(o.value)
                          setOpen(false)
                        }}
                        className={[
                          'flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition-colors',
                          active ? 'text-content' : 'text-content-muted hover:bg-surface-2 hover:text-content',
                        ].join(' ')}
                      >
                        {o.label}
                        {active && <Check size={16} className="text-primary" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>,
            document.body,
          )
        })()
      : null

  return (
    <div className="relative">
      {/* trigger */}
      <button
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-content transition-colors hover:bg-surface-2"
      >
        {LeftIcon && <LeftIcon size={size === 'md' ? 20 : 16} className="text-accent" />}
        <span className={labelCls}>{selected?.label ?? placeholder}</span>
        <ChevronDown
          size={size === 'md' ? 18 : 15}
          className={`text-content-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {menu}
    </div>
  )
}
