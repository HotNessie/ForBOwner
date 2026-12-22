import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Sheet from '../ui/Sheet'
import { meApi } from '../../api/me'
import { useAuthStore } from '../../store/authStore'
import { useStoreStore } from '../../store/storeStore'
import { toast } from '../../store/toastStore'

// 회원 탈퇴: 안내 확인 + 본인 확인 (비밀번호 계정은 비밀번호, 카카오로만 가입한 계정은 '탈퇴' 입력)
//  - 근무자: 연동된 매장과의 연결만 끊기고, 근무 기록·급여는 매장에 남는다
//  - 사장: 운영 중인 매장이 있으면 서버가 거절한다 (오류 메시지가 토스트로 표시됨)
export default function WithdrawSheet({ onClose }: { onClose: () => void }) {
  const isOwner = useAuthStore((s) => s.user?.role === 'OWNER')
  const hasPassword = useAuthStore((s) => s.user?.hasPassword ?? true)
  const clearSession = useAuthStore((s) => s.clearSession)
  const resetStores = useStoreStore((s) => s.reset)
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')

  const withdrawM = useMutation({
    mutationFn: () => meApi.withdraw(hasPassword ? { password } : { confirmText: password }),
    onSuccess: () => {
      clearSession()
      resetStores()
      qc.clear() // 이전 계정의 캐시 데이터 제거
      toast('탈퇴했습니다.', 'success')
      navigate('/login', { replace: true })
    },
  })

  return (
    <Sheet title="회원 탈퇴" onClose={onClose}>
      <ul className="mb-4 list-disc space-y-1 pl-4 text-sm text-content-muted">
        {isOwner ? (
          <li>운영 중인 매장이 있으면 탈퇴할 수 없습니다. 매장 설정에서 매장을 먼저 삭제하세요.</li>
        ) : (
          <li>연동된 매장과의 연결이 끊깁니다. 매장의 근무 기록과 급여 내역은 매장에 남습니다.</li>
        )}
        <li>작성한 피드 글은 남고 작성자는 "탈퇴한 사용자"로 표시됩니다.</li>
        <li>탈퇴 후에는 되돌릴 수 없습니다. {hasPassword ? '같은 이메일로' : '같은 카카오 계정으로'} 다시 가입할 수 있습니다.</li>
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (password) withdrawM.mutate()
        }}
        className="space-y-3"
      >
        <input
          type={hasPassword ? 'password' : 'text'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={hasPassword ? '비밀번호 확인' : "확인을 위해 '탈퇴'를 입력하세요"}
          autoComplete={hasPassword ? 'current-password' : 'off'}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-danger focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-border py-2 text-sm text-content-muted hover:text-content"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={(hasPassword ? !password : password.trim() !== '탈퇴') || withdrawM.isPending}
            className="flex-1 rounded-lg bg-danger py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-40"
          >
            탈퇴
          </button>
        </div>
      </form>
    </Sheet>
  )
}
