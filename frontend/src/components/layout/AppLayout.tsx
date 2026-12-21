import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useStoreStore } from '../../store/storeStore'
import { OWNER_NAV, EMPLOYEE_NAV, type NavItem } from '../../config/nav'
import { HeaderSettingsProvider, useHeaderActionsContent, useHeaderSettingsContent } from '../../context/headerSettings'
import StoreSwitcher from './StoreSwitcher'
import ClockButton from '../attendance/ClockButton'

export default function AppLayout() {
  const user = useAuthStore((s) => s.user)
  const fetchStores = useStoreStore((s) => s.fetchStores)
  const { pathname } = useLocation()

  // 역할별 메뉴 선택
  const nav: NavItem[] = user?.role === 'OWNER' ? OWNER_NAV : EMPLOYEE_NAV

  // 로그인 사용자의 역할이 정해지면 매장 목록을 불러온다
  useEffect(() => {
    if (user) {
      fetchStores(user.role)
    }
  }, [user, fetchStores])

  // NavLink 기본 활성 판정 + 더보기처럼 하위 화면(match)에 있을 때도 활성
  const isActive = (item: NavItem, active: boolean) =>
    active || (item.match ?? []).some((p) => pathname === p || pathname.startsWith(p + '/'))

  // 활성 메뉴 스타일 (NavLink가 현재 경로면 isActive=true)
  const linkClass = (isActive: boolean) =>
    [
      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
      isActive
        ? 'bg-primary text-white'
        : 'text-content-muted hover:bg-surface-2 hover:text-content',
    ].join(' ')

  return (
    <HeaderSettingsProvider>
    <div className="h-dvh flex flex-col overflow-hidden bg-bg text-content">
      {/* 헤더: 매장 드롭다운 + 프로필 + 출퇴근 + 화면 설정(기어, 있을 때만) */}
      <header className="flex h-16 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <StoreSwitcher />
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-sm text-content-muted">
            {user?.name} ({user?.role === 'OWNER' ? '사장' : '근무자'})
          </span>
          <ClockButton />
          <div className="flex items-center gap-1">
            <HeaderActions />
            <HeaderMenu />
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* 데스크탑 사이드바 (lg 이상에서만 표시) */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-border p-3 gap-1">
          {nav.map((item) => (
            <NavLink key={item.path} to={item.path} className={({ isActive: a }) => linkClass(isActive(item, a))}>
              <item.icon size={18} className={item.iconClass} />
              {item.label}
            </NavLink>
          ))}
        </aside>

        {/* 바디: 라우터가 현재 메뉴 화면을 채움. 모바일 하단탭 공간 확보(pb) */}
        <main className="flex-1 min-w-0 p-4 pb-16 lg:pb-4 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {/* 모바일 하단 탭 (lg 미만에서만 표시) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 flex border-t border-border bg-surface">
        {nav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive: a }) =>
              [
                'flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[10px] whitespace-nowrap',
                isActive(item, a) ? 'text-primary' : 'text-content-muted',
              ].join(' ')
            }
          >
            <item.icon size={20} className={item.iconClass} />
            {item.short ?? item.label}
          </NavLink>
        ))}
      </nav>
    </div>
    </HeaderSettingsProvider>
  )
}

// 현재 페이지가 기어 옆에 등록한 버튼 (없으면 아무것도 그리지 않음)
function HeaderActions() {
  return <>{useHeaderActionsContent()}</>
}

// 헤더 우측 설정(기어) 메뉴: 현재 화면이 등록한 설정 UI 전용. 등록된 설정이 없으면 기어도 숨김
// (로그아웃·회원 탈퇴·근무지 관리는 하단 탭 "더보기"에 있음)
function HeaderMenu() {
  const content = useHeaderSettingsContent()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  // 페이지 이동 시 닫기
  useEffect(() => setOpen(false), [location.pathname])

  if (!content) return null

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content"
        aria-label="화면 설정"
      >
        <Settings size={18} />
      </button>

      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-lg border border-border bg-surface p-2 shadow-lg">
            {content}
          </div>
        </>
      )}
    </div>
  )
}
