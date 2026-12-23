import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LogOut, UserX } from 'lucide-react'
import { meApi } from '../api/me'
import { useAuthStore } from '../store/authStore'
import { useStoreStore } from '../store/storeStore'
import { toast } from '../store/toastStore'
import WithdrawSheet from '../components/layout/WithdrawSheet'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'
const labelClass = 'mb-1 block text-xs font-medium text-content-muted'

// 계정 설정 (더보기 > 계정 설정)
//  - 내 정보: 이름·전화번호 수정. 로그인 방법과 역할은 보기만 (역할은 바꿀 수 없음)
//  - 비밀번호 변경: 이메일 가입 계정만
//  - 로그아웃 / 회원 탈퇴
export default function AccountPage() {
  const user = useAuthStore((s) => s.user)
  if (!user) return null
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ProfileSection key={user.id} />
      {user.hasPassword && <PasswordSection />}
      <SessionSection />
    </div>
  )
}

// 내 정보: 이름·전화번호 + 로그인 방법·역할(읽기 전용)
function ProfileSection() {
  const user = useAuthStore((s) => s.user)!
  const setUser = useAuthStore((s) => s.setUser)
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone ?? '')

  const changed = name.trim() !== user.name || phone.trim() !== (user.phone ?? '')
  const saveM = useMutation({
    mutationFn: () => meApi.updateAccount({ name: name.trim(), phone: phone.trim() }),
    onSuccess: (u) => {
      setUser(u)
      setName(u.name)
      setPhone(u.phone ?? '')
      toast('저장했습니다.', 'success')
    },
  })

  const loginMethods = [
    user.email && `이메일 (${user.email})`,
    user.socialProviders.includes('KAKAO') && '카카오',
  ].filter(Boolean)

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="mb-3 text-sm font-semibold text-content">내 정보</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (changed && name.trim()) saveM.mutate()
        }}
        className="space-y-3"
      >
        <div>
          <label className={labelClass}>이름</label>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} className={inputClass} />
          <p className="mt-1 text-xs text-content-subtle">
            피드 글과 연동 요청에 보이는 이름입니다. 매장 달력의 이름은 매장마다 따로 정해집니다.
          </p>
        </div>
        <div>
          <label className={labelClass}>전화번호 (선택)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="010-1234-5678"
            className={inputClass}
          />
          <p className="mt-1 text-xs text-content-subtle">새 매장에 합류할 때 매장 프로필의 연락처로 쓰입니다.</p>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-1 text-sm">
          <dt className="text-content-muted">로그인 방법</dt>
          <dd className="text-content">{loginMethods.join(', ')}</dd>
          <dt className="text-content-muted">역할</dt>
          <dd className="text-content">
            {user.role === 'OWNER' ? '사장' : '근무자'}
            <span className="ml-2 text-xs text-content-subtle">가입 후에는 바꿀 수 없습니다</span>
          </dd>
        </dl>

        <button
          type="submit"
          disabled={!changed || !name.trim() || saveM.isPending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          저장
        </button>
      </form>
    </section>
  )
}

// 비밀번호 변경 (이메일 가입 계정만)
function PasswordSection() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')

  const mismatch = confirm !== '' && next !== confirm
  const tooShort = next !== '' && next.length < 8
  const canSubmit = current && next.length >= 8 && next === confirm

  const changeM = useMutation({
    mutationFn: () => meApi.changePassword({ currentPassword: current, newPassword: next }),
    onSuccess: () => {
      setCurrent('')
      setNext('')
      setConfirm('')
      toast('비밀번호를 변경했습니다.', 'success')
    },
  })

  return (
    <section className="rounded-lg border border-border bg-surface p-4">
      <h3 className="mb-3 text-sm font-semibold text-content">비밀번호 변경</h3>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (canSubmit) changeM.mutate()
        }}
        className="space-y-3"
      >
        <div>
          <label className={labelClass}>현재 비밀번호</label>
          <input
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>새 비밀번호 (8자 이상)</label>
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password"
            className={inputClass}
          />
          {tooShort && <p className="mt-1 text-xs text-danger">8자 이상 입력하세요.</p>}
        </div>
        <div>
          <label className={labelClass}>새 비밀번호 확인</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            className={inputClass}
          />
          {mismatch && <p className="mt-1 text-xs text-danger">새 비밀번호가 서로 다릅니다.</p>}
        </div>
        <button
          type="submit"
          disabled={!canSubmit || changeM.isPending}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
        >
          변경
        </button>
      </form>
    </section>
  )
}

// 로그아웃 / 회원 탈퇴
function SessionSection() {
  const logout = useAuthStore((s) => s.logout)
  const resetStores = useStoreStore((s) => s.reset)
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [withdrawing, setWithdrawing] = useState(false)

  const handleLogout = async () => {
    await logout()
    resetStores()
    qc.clear()
    navigate('/login')
  }

  return (
    <>
      <section className="space-y-2">
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface py-2.5 text-sm text-content hover:bg-surface-2"
        >
          <LogOut size={16} /> 로그아웃
        </button>
        <button
          onClick={() => setWithdrawing(true)}
          className="flex w-full items-center justify-center gap-1.5 py-2 text-xs text-content-subtle hover:text-danger"
        >
          <UserX size={14} /> 회원 탈퇴
        </button>
      </section>
      {withdrawing && <WithdrawSheet onClose={() => setWithdrawing(false)} />}
    </>
  )
}
