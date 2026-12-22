import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import KakaoLoginButton from '../components/auth/KakaoLoginButton'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch {
      setError('이메일 또는 비밀번호가 올바르지 않습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface border border-border p-8">
        <h1 className="mb-6 text-center text-2xl font-bold text-content">매장 관리</h1>

        <KakaoLoginButton />
        <div className="my-5 flex items-center gap-3 text-xs text-content-subtle">
          <div className="h-px flex-1 bg-border" />
          또는 이메일로 로그인
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">이메일</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
              placeholder="example@email.com"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
              placeholder="********"
              required
            />
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2 font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-content-muted">
          계정이 없으신가요?{' '}
          <Link to="/register" className="text-accent hover:underline">회원가입</Link>
        </p>
      </div>
    </div>
  )
}
