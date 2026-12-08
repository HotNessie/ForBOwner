import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { LogOut, Settings, Store, UserX } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useStoreStore } from '../../store/storeStore'
import { OWNER_NAV, EMPLOYEE_NAV, type NavItem } from '../../config/nav'
import { HeaderSettingsProvider, useHeaderActionsContent, useHeaderSettingsContent } from '../../context/headerSettings'
import StoreSwitcher from './StoreSwitcher'
import ClockButton from '../attendance/ClockButton'
import WithdrawSheet from './WithdrawSheet'

export default function AppLayout() {
  const { user, logout } = useAuthStore()
  const { fetchStores, reset } = useStoreStore()
  const navigate = useNavigate()

  // 역할별 메뉴 선택
  const nav: NavItem[] = user?.role === 'OWNER' ? OWNER_NAV : EMPLOYEE_NAV

  // 로그인 사용자의 역할이 정해지면 매장 목록을 불러온다
  useEffect(() => {
    if (user) {
      fetchStores(user.role)
    }
  }, [user, fetchStores])

  const handleLogout = async () => {
    await logout()
    reset()
    navigate('/login')
  }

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
      {/* 헤더: 매장 드롭다운 + 프로필 + 출퇴근 + 설정(기어) */}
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
            <HeaderMenu onLogout={handleLogout} />
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* 데스크탑 사이드바 (lg 이상에서만 표시) */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-border p-3 gap-1">
          {nav.map((item) => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => linkClass(isActive)}>
              <item.icon size={18} />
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
            className={({ isActive }) =>
              [
                'flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[10px] whitespace-nowrap',
                isActive ? 'text-primary' : 'text-content-muted',
              ].join(' ')
            }
          >
            <item.icon size={20} />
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

// 헤더 우측 설정(기어) 메뉴. 현재 페이지가 등록한 설정 UI + 공통 로그아웃
function HeaderMenu({ onLogout }: { onLogout: () => void }) {
  const content = useHeaderSettingsContent()
  const isEmployee = useAuthStore((s) => s.user?.role === 'EMPLOYEE')
  const [open, setOpen] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const location = useLocation()

  // 페이지 이동 시 닫기
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg p-1.5 text-content-muted hover:bg-surface-2 hover:text-content"
        aria-label="설정"
      >
        <Settings size={18} />
      </button>

      {open && (
        <>
          <button className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-lg border border-border bg-surface p-2 shadow-lg">
            {/* 페이지별 설정 (있을 때만) */}
            {content && <div className="mb-2 border-b border-border pb-2">{content}</div>}
            {/* 근무자: 내 매장 (매장 찾기·연동 요청·내 프로필) */}
            {isEmployee && (
              <NavLink
                to="/my-stores"
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-content-muted hover:bg-surface-2 hover:text-content"
              >
                <Store size={16} /> 내 매장
              </NavLink>
            )}
            {/* 공통: 로그아웃 (추후 전용 설정 페이지로 이동 예정) */}
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-content-muted hover:bg-surface-2 hover:text-content"
            >
              <LogOut size={16} /> 로그아웃
            </button>
            <button
              onClick={() => {
                setOpen(false)
                setWithdrawing(true)
              }}
              className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-content-subtle hover:bg-surface-2 hover:text-danger"
            >
              <UserX size={16} /> 회원 탈퇴
            </button>
          </div>
        </>
      )}
      {withdrawing && <WithdrawSheet onClose={() => setWithdrawing(false)} />}
    </div>
  )
}
