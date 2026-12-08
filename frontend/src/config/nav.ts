import {
  Calendar,
  CalendarClock,
  ClipboardList,
  Users,
  Package,
  BookOpen,
  MessageSquare,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string // 데스크톱 사이드바용 전체 라벨
  short?: string // 모바일 하단 탭용 짧은 라벨 (없으면 label 사용)
  icon: LucideIcon
}

// 사장·근무자 공통 메뉴
//  - /schedule       : 매장 근무 달력 (근무·예상급여, 대타 요청, 내 근무 수정)
//  - /my-schedule    : 내 근무 일정 (여러 매장 통합, 본인 예상·완료 + 급여)
//  - /purchase       : 발주 + 재고(탭)
const COMMON_NAV: NavItem[] = [
  { path: '/preplist', label: '준비 리스트', short: '준비', icon: ClipboardList },
  { path: '/schedule', label: '매장 달력', short: '달력', icon: Calendar },
  { path: '/my-schedule', label: '내 근무 일정', short: '내일정', icon: CalendarClock },
  { path: '/community', label: '커뮤니티', icon: MessageSquare },
  { path: '/recipes', label: '레시피·메뉴얼', short: '자료실', icon: BookOpen },
  { path: '/purchase', label: '발주·재고', short: '재고', icon: Package },
]

// 사장 전용 메뉴 (공통 + 관리 기능)
const OWNER_EXTRA_NAV: NavItem[] = [
  { path: '/employees', label: '근무자', icon: Users },
  { path: '/settings', label: '매장 설정', short: '설정', icon: Settings },
]

export const OWNER_NAV: NavItem[] = [...COMMON_NAV, ...OWNER_EXTRA_NAV]
export const EMPLOYEE_NAV: NavItem[] = COMMON_NAV
