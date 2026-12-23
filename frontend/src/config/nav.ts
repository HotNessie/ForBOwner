import {
  Calendar,
  CalendarClock,
  ClipboardList,
  Package,
  BookOpen,
  MessageSquare,
  MoreHorizontal,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  path: string
  label: string // 데스크톱 사이드바용 전체 라벨
  short?: string // 모바일 하단 탭용 짧은 라벨 (없으면 label 사용)
  icon: LucideIcon
  match?: string[] // 이 경로들에 있을 때도 활성으로 표시 (더보기의 하위 화면)
  iconClass?: string // 아이콘 추가 스타일 (점 3개 아이콘처럼 작아 보이는 경우 확대)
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

// 더보기: 자주 쓰지 않는 기능 모음 (근무자·매장 설정·근무지 관리·계정)
//  하위 화면(/employees 등)에 있을 때도 더보기 탭이 켜져 있도록 match에 등록
export const MORE_SUB_PATHS = ['/employees', '/settings', '/my-stores', '/account']
const MORE_NAV: NavItem = { path: '/more', label: '더보기', icon: MoreHorizontal, iconClass: 'scale-125', match: MORE_SUB_PATHS }

export const OWNER_NAV: NavItem[] = [...COMMON_NAV, MORE_NAV]
export const EMPLOYEE_NAV: NavItem[] = [...COMMON_NAV, MORE_NAV]
