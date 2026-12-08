import { Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStoreStore } from '../../store/storeStore'
import { useAuthStore } from '../../store/authStore'
import Dropdown from '../ui/Dropdown'

// 헤더에 고정되는 매장 선택. 여기서 바꾸면 모든 화면이 그 매장 기준으로 갱신됨
export default function StoreSwitcher() {
  const { stores, currentStoreId, selectStore } = useStoreStore()
  const isEmployee = useAuthStore((s) => s.user?.role === 'EMPLOYEE')

  if (stores.length === 0) {
    // 근무자는 매장을 찾아 연동을 요청하는 화면으로 안내
    return isEmployee ? (
      <Link
        to="/my-stores"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-content-muted hover:text-content"
      >
        <Store size={16} /> 매장 찾기
      </Link>
    ) : (
      <span className="text-content-muted text-sm">매장 없음</span>
    )
  }

  return (
    <Dropdown
      value={currentStoreId}
      options={stores.map((s) => ({ value: s.id, label: s.name }))}
      onChange={(v) => selectStore(Number(v))}
      leftIcon={Store}
      size="md"
    />
  )
}
