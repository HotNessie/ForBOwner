import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from './store/authStore'
import { toast } from './store/toastStore'
import { errMsg } from './lib/error'
import Toaster from './components/ui/Toaster'
import ConfirmDialog from './components/ui/ConfirmDialog'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import KakaoCallbackPage from './pages/KakaoCallbackPage'
import PrepListPage from './pages/PrepListPage'
import SchedulePage from './pages/SchedulePage'
import MySchedulePage from './pages/MySchedulePage'
import MorePage from './pages/MorePage'
import AccountPage from './pages/AccountPage'
import MoreSubLayout from './components/layout/MoreSubLayout'
import EmployeesPage from './pages/EmployeesPage'
import CommunityPage from './pages/CommunityPage'
import SettingsPage from './pages/SettingsPage'
import PurchasePage from './pages/PurchasePage'
import RecipesPage from './pages/RecipesPage'
import MyStoresPage from './pages/MyStoresPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60, // 1분간 캐시 유지
    },
  },
  // 모든 변경 요청(mutation)의 공통 실패 처리: 페이지마다 onError를 달지 않아도 실패가 묻히지 않게 한다
  //  1) 서버 메시지를 토스트로 표시
  //  2) 조회 데이터를 다시 불러와 화면을 서버 상태로 되돌림
  //     (예: 완료 처리 실패 시 이미 흐려진 준비 리스트 항목이 원래대로 돌아오도록)
  mutationCache: new MutationCache({
    onError: (error) => {
      toast(errMsg(error))
      queryClient.invalidateQueries()
    },
  }),
})

// 로그인 후 역할별 첫 화면으로 이동 (사장=근무 달력, 근무자=준비 리스트)
function RoleLanding() {
  const { user } = useAuthStore()
  return <Navigate to={user?.role === 'OWNER' ? '/schedule' : '/preplist'} replace />
}

export default function App() {
  const { init, loading } = useAuthStore()

  // 앱 시작 시 토큰으로 사용자 정보(역할 포함) 복원
  useEffect(() => {
    init()
  }, [init])

  // 사용자 정보 복원 중에는 로딩 화면 (역할을 알아야 라우팅되므로)
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-content-muted">
        불러오는 중...
      </div>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <ConfirmDialog />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/oauth/callback/kakao" element={<KakaoCallbackPage />} />

          {/* 로그인 필요 영역: 공통 레이아웃(헤더+메뉴) 안에서 각 화면을 렌더 */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<RoleLanding />} />
            <Route path="/preplist" element={<PrepListPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/my-schedule" element={<MySchedulePage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/purchase" element={<PurchasePage />} />
            <Route path="/more" element={<MorePage />} />
            {/* 더보기 하위 화면: 위에 "더보기" 돌아가기 링크 */}
            <Route element={<MoreSubLayout />}>
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/my-stores" element={<MyStoresPage />} />
              <Route path="/account" element={<AccountPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
