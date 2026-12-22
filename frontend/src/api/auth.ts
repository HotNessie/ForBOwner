import { api } from '../lib/axios'

export interface Tokens {
  accessToken: string
  refreshToken: string
}

// 카카오 로그인 결과: 가입된 사람은 바로 토큰, 처음 온 사람은 가입 토큰(10분) + 카카오 닉네임
export type OAuthLoginResult =
  | { status: 'LOGIN'; tokens: Tokens; signupToken: null; nickname: null }
  | { status: 'SIGNUP_REQUIRED'; tokens: null; signupToken: string; nickname: string | null }

export const authApi = {
  // 카카오 로그인 페이지 주소 (state: 돌아왔을 때 같은지 확인할 임의 값)
  kakaoUrl: (state: string): Promise<string> =>
    api.get('/auth/oauth/kakao/url', { params: { state } }).then((r) => r.data.data.url),

  kakaoLogin: (code: string): Promise<OAuthLoginResult> =>
    api.post('/auth/oauth/kakao', { code }).then((r) => r.data.data),

  oauthSignup: (input: { signupToken: string; name: string; role: 'OWNER' | 'EMPLOYEE' }): Promise<Tokens> =>
    api.post('/auth/oauth/signup', input).then((r) => r.data.data),
}

// 카카오 로그인 시작: state를 만들어 이 탭에 저장해 두고 카카오 로그인 페이지로 이동
export const KAKAO_STATE_KEY = 'kakaoOAuthState'
export async function startKakaoLogin() {
  const state = crypto.randomUUID()
  sessionStorage.setItem(KAKAO_STATE_KEY, state)
  window.location.href = await authApi.kakaoUrl(state)
}
