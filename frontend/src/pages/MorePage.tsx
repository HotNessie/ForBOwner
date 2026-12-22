import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, LogOut, Plus, Settings, Store, UserX, Users, type LucideIcon } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { useStoreStore } from '../store/storeStore'
import WithdrawSheet from '../components/layout/WithdrawSheet'
import { NewStoreSheet } from '../components/store/StoreForm'

// 더보기: 자주 쓰지 않는 기능 모음. 항목을 누르면 해당 화면(또는 창)이 열린다
//  사장: 근무자 / 매장 설정 / 매장 추가
//  근무자: 근무지 관리 (내 프로필·퇴사·지난 매장·매장 찾기)
//  공통: 로그아웃 / 회원 탈퇴
export default function MorePage() {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const resetStores = useStoreStore((s) => s.reset)
  const qc = useQueryClient()
  const navigate = useNavigate()
  const isOwner = user?.role === 'OWNER'

  const [sheet, setSheet] = useState<'newStore' | 'withdraw' | null>(null)

  const handleLogout = async () => {
    await logout()
    resetStores()
    qc.clear()
    navigate('/login')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* 내 계정 */}
      <div className="px-1">
        <p className="text-base font-semibold text-content">{user?.name}</p>
        <p className="text-xs text-content-muted">
          {user?.email ?? (user?.socialProviders.includes('KAKAO') ? '카카오 로그인' : '')} · {isOwner ? '사장' : '근무자'}
        </p>
      </div>

      {isOwner ? (
        <Group title="매장 관리">
          <Item to="/employees" icon={Users} label="근무자" desc="근무자 등록·수정, 연동 요청 승인, 퇴직 처리" />
          <Item to="/settings" icon={Settings} label="매장 설정" desc="매장 정보, 기본 시급, 파트, 매장 삭제" />
          <Item onClick={() => setSheet('newStore')} icon={Plus} label="매장 추가" desc="새 매장을 만들고 바로 전환" />
        </Group>
      ) : (
        <Group title="근무지">
          <Item to="/my-stores" icon={Store} label="근무지 관리" desc="내 프로필, 퇴사, 지난 매장 기록, 매장 찾기" />
        </Group>
      )}

      <Group title="계정">
        <Item onClick={handleLogout} icon={LogOut} label="로그아웃" />
        <Item onClick={() => setSheet('withdraw')} icon={UserX} label="회원 탈퇴" danger />
      </Group>

      {sheet === 'newStore' && <NewStoreSheet onClose={() => setSheet(null)} />}
      {sheet === 'withdraw' && <WithdrawSheet onClose={() => setSheet(null)} />}
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 px-1 text-xs font-semibold text-content-subtle">{title}</h3>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">{children}</ul>
    </section>
  )
}

// 메뉴 한 줄. to가 있으면 화면 이동, 없으면 onClick (창 열기·로그아웃)
function Item({
  to,
  onClick,
  icon: Icon,
  label,
  desc,
  danger,
}: {
  to?: string
  onClick?: () => void
  icon: LucideIcon
  label: string
  desc?: string
  danger?: boolean
}) {
  const body = (
    <>
      <Icon size={18} className={danger ? 'text-danger' : 'text-content-muted'} />
      <div className="min-w-0 flex-1 text-left">
        <p className={`text-sm ${danger ? 'text-danger' : 'text-content'}`}>{label}</p>
        {desc && <p className="truncate text-xs text-content-muted">{desc}</p>}
      </div>
      {to && <ChevronRight size={16} className="shrink-0 text-content-subtle" />}
    </>
  )
  const cls = 'flex w-full items-center gap-3 px-4 py-3 hover:bg-surface-2'
  return (
    <li>
      {to ? (
        <Link to={to} className={cls}>
          {body}
        </Link>
      ) : (
        <button onClick={onClick} className={cls}>
          {body}
        </button>
      )}
    </li>
  )
}
