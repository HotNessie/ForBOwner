import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi, KAKAO_STATE_KEY } from '../api/auth'
import { useAuthStore } from '../store/authStore'

type Role = 'OWNER' | 'EMPLOYEE'

const errorMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback

// 카카오 로그인 후 돌아오는 화면 (/oauth/callback/kakao?code=...&state=...)
//  1) state가 로그인 시작 때 저장한 값과 같은지 확인 (다른 사이트가 꾸민 요청 차단)
//  2) 코드를 서버로 보내 로그인. 가입된 사람은 바로 홈으로
//  3) 처음 온 사람은 이 화면에서 역할·이름을 고르고 가입
export default function KakaoCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const loginWithTokens = useAuthStore((s) => s.loginWithTokens)

  const [error, setError] = useState('')
  const [signupToken, setSignupToken] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('EMPLOYEE')
  const [submitting, setSubmitting] = useState(false)

  // 카카오 코드는 한 번만 쓸 수 있다. 개발 모드에서 effect가 두 번 실행돼도 한 번만 보내도록
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const code = params.get('code')
    const state = params.get('state')
    const saved = sessionStorage.getItem(KAKAO_STATE_KEY)
    sessionStorage.removeItem(KAKAO_STATE_KEY)

    if (params.get('error')) {
      setError('카카오 로그인을 취소했습니다.')
      return
    }
    if (!code || !state || state !== saved) {
      setError('잘못된 로그인 요청입니다. 다시 시도해주세요.')
      return
    }

    authApi
      .kakaoLogin(code)
      .then(async (r) => {
        if (r.status === 'LOGIN') {
          await loginWithTokens(r.tokens.accessToken, r.tokens.refreshToken)
          navigate('/', { replace: true })
        } else {
          setSignupToken(r.signupToken)
          setName(r.nickname ?? '')
        }
      })
      .catch((err) => setError(errorMessage(err, '카카오 로그인에 실패했습니다. 다시 시도해주세요.')))
  }, [params, navigate, loginWithTokens])

  const signup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signupToken || !name.trim()) return
    setError('')
    setSubmitting(true)
    try {
      const t = await authApi.oauthSignup({ signupToken, name: name.trim(), role })
      await loginWithTokens(t.accessToken, t.refreshToken)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err, '가입에 실패했습니다.'))
      setSubmitting(false)
    }
  }

  const roleBtn = (active: boolean) =>
    [
      'flex-1 rounded-lg border py-2 text-sm font-medium transition-colors',
      active ? 'border-primary bg-primary text-white' : 'border-border bg-bg text-content-muted hover:text-content',
    ].join(' ')

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8">
        {signupToken ? (
          <form onSubmit={signup} className="space-y-4">
            <div>
              <h1 className="text-xl font-bold text-content">처음 오셨네요</h1>
              <p className="mt-1 text-sm text-content-muted">역할과 이름을 정하면 가입이 끝납니다.</p>
            </div>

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
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                required
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
                placeholder="매장에서 보일 이름"
              />
              <p className="mt-1 text-xs text-content-subtle">매장 달력과 커뮤니티에 이 이름으로 보입니다.</p>
            </div>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="w-full rounded-lg bg-primary py-2 font-medium text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting ? '가입 중...' : '가입하기'}
            </button>
          </form>
        ) : error ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-danger">{error}</p>
            <Link to="/login" replace className="inline-block text-sm text-accent hover:underline">
              로그인 화면으로
            </Link>
          </div>
        ) : (
          <p className="text-center text-sm text-content-muted">카카오 로그인 중...</p>
        )}
      </div>
    </div>
  )
}
