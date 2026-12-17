import { Link, Outlet } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

// 더보기의 하위 화면(근무자, 매장 설정, 근무지 관리) 위에 "더보기로 돌아가기"를 붙이는 레이아웃
export default function MoreSubLayout() {
  return (
    <>
      <div className="mx-auto mb-3 max-w-2xl">
        <Link
          to="/more"
          className="inline-flex items-center gap-0.5 text-sm text-content-muted hover:text-content"
        >
          <ChevronLeft size={16} /> 더보기
        </Link>
      </div>
      <Outlet />
    </>
  )
}
