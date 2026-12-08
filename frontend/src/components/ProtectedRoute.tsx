import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

// 로그인 상태일 때만 접근 허용. 미로그인 시 /login으로 리다이렉트
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}
