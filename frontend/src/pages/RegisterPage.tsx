import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/axios'
import KakaoLoginButton from '../components/auth/KakaoLoginButton'

type Role = 'OWNER' | 'EMPLOYEE'

export default function RegisterPage() {
  const [form, setForm] = useState({ email: '', password: '', name: '', phone: '' })
  const [role, setRole] = useState<Role>('OWNER')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/auth/register', { ...form, role })
      navigate('/login')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        '회원가입에 실패했습니다.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  // 역할 선택 버튼 스타일
  const roleBtn = (active: boolean) =>
    [
      'flex-1 rounded-lg border py-2 text-sm font-medium transition-colors',
      active
        ? 'border-primary bg-primary text-white'
        : 'border-border bg-bg text-content-muted hover:text-content',
    ].join(' ')

  const inputClass =
    'w-full rounded-lg border border-border bg-bg px-3 py-2 text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface border border-border p-8">
        <h1 className="mb-6 text-center text-2xl font-bold text-content">회원가입</h1>

        <KakaoLoginButton label="카카오로 시작하기" />
        <div className="my-5 flex items-center gap-3 text-xs text-content-subtle">
          <div className="h-px flex-1 bg-border" />
          또는 이메일로 가입
          <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 역할 선택 */}
          <div className="flex gap-2">
            <button type="button" onClick={() => setRole('OWNER')} className={roleBtn(role === 'OWNER')}>
              사장님
            </button>
            <button type="button" onClick={() => setRole('EMPLOYEE')} className={roleBtn(role === 'EMPLOYEE')}>
              근무자
            </button>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">이름</label>
            <input type="text" name="name" value={form.name} onChange={handleChange} className={inputClass} required />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">이메일</label>
            <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} required />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">
              전화번호
            </label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className={inputClass}
              placeholder="010-1234-5678"
              required={role === 'EMPLOYEE'}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-content-muted">비밀번호 (8자 이상)</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              className={inputClass}
              minLength={8}
              required
            />
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-2 font-medium text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? '가입 중...' : '가입하기'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-content-muted">
          이미 계정이 있으신가요?{' '}
          <Link to="/login" className="text-accent hover:underline">로그인</Link>
        </p>
      </div>
    </div>
  )
}
