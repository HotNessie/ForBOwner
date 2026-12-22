import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { startKakaoLogin } from '../../api/auth'

// 카카오 로그인 버튼 (카카오 디자인 가이드: 노란 배경 #FEE500 + 검은 글자)
export default function KakaoLoginButton({ label = '카카오 로그인' }: { label?: string }) {
  const [loading, setLoading] = useState(false)
  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true)
        try {
          await startKakaoLogin()
        } catch {
          setLoading(false)
        }
      }}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FEE500] py-2 font-medium text-black/85 hover:brightness-95 disabled:opacity-50"
    >
      <MessageCircle size={18} fill="currentColor" />
      {loading ? '이동 중...' : label}
    </button>
  )
}
