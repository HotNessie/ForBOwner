import { create } from 'zustand'
import { api } from '../lib/axios'

// 로그인한 사용자 정보 (역할 분기에 사용)
export interface AuthUser {
  id: number
  email: string | null // 카카오로만 가입하면 없음
  name: string
  phone: string | null
  role: 'OWNER' | 'EMPLOYEE'
  hasPassword: boolean // 이메일·비밀번호 로그인 가능 여부
  socialProviders: 'KAKAO'[] // 연결된 소셜 로그인
}

interface AuthState {
  isAuthenticated: boolean
  user: AuthUser | null
  loading: boolean // 앱 시작 시 사용자 정보 복원 중인지
  login: (email: string, password: string) => Promise<void>
  loginWithTokens: (accessToken: string, refreshToken: string) => Promise<void> // 카카오 로그인·가입 후
  logout: () => Promise<void>
  setUser: (user: AuthUser) => void // 계정 설정 저장 후 바뀐 내 정보 반영
  clearSession: () => void // 서버 호출 없이 로그인 정보만 지움 (탈퇴 직후)
  init: () => Promise<void>
}

// 토큰으로 내 정보(/auth/me) 조회
async function fetchMe(): Promise<AuthUser> {
  const res = await api.get('/auth/me')
  return res.data.data
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  loading: true,

  // 앱 시작 시: 토큰이 있으면 내 정보를 복원, 없으면 비로그인
  init: async () => {
    const token = localStorage.getItem('accessToken')
    if (!token) {
      set({ isAuthenticated: false, user: null, loading: false })
      return
    }
    try {
      const user = await fetchMe()
      set({ isAuthenticated: true, user, loading: false })
    } catch {
      // 토큰 만료/무효 → 로그아웃 상태로
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      set({ isAuthenticated: false, user: null, loading: false })
    }
  },

  login: async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    const { accessToken, refreshToken } = res.data.data
    await useAuthStore.getState().loginWithTokens(accessToken, refreshToken)
  },

  loginWithTokens: async (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('refreshToken', refreshToken)
    const user = await fetchMe()
    set({ isAuthenticated: true, user })
  },

  setUser: (user) => set({ user }),

  clearSession: () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    set({ isAuthenticated: false, user: null })
  },

  logout: async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      set({ isAuthenticated: false, user: null })
    }
  },
}))
