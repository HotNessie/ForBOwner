import { api } from '../lib/axios'
import type { AuthUser } from '../store/authStore'
import type { EmployeePayroll } from './payroll'

export type LinkStatus = 'UNLINKED' | 'LINKED'

// 근무자 본인이 보는 매장별 연동 프로필
export interface MyProfile {
  employeeId: number
  storeId: number
  storeName: string
  storeAddress: string | null
  name: string
  position: string | null
  hourlyWage: number | null
  hiredOn: string | null
  resignedOn: string | null // 퇴사한 매장(past-profiles)에만 값이 있음
  linkStatus: LinkStatus
}

// 내가 보낸 매장 연동 요청 (승인 대기 중)
export interface MyJoinRequest {
  id: number
  storeId: number
  storeName: string
  storeAddress: string | null
  requestedAt: string
}

// 매장 검색 결과. state: 요청 가능 / 승인 대기 / 이미 연동됨
export interface StoreSearchResult {
  storeId: number
  name: string
  address: string | null
  state: 'NONE' | 'REQUESTED' | 'MEMBER'
}

export const meApi = {
  // 회원 탈퇴 (비밀번호 확인)
  // 계정 설정: 이름·전화번호(비우면 삭제) → 바뀐 내 정보
  updateAccount: (input: { name: string; phone: string }): Promise<AuthUser> =>
    api.patch('/me/account', input).then((r) => r.data.data),

  // 비밀번호 변경 (이메일 가입 계정만)
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    api.post('/me/account/password', input),

  // 본인 확인: 비밀번호 계정은 password, 카카오로만 가입한 계정은 confirmText('탈퇴')
  withdraw: (input: { password?: string; confirmText?: string }) => api.post('/me/withdraw', input),

  // 현재 멤버인 매장의 내 프로필
  profiles: (): Promise<MyProfile[]> => api.get('/me/profiles').then((r) => r.data.data),

  // 이 매장 퇴사 (즉시). 매장 접근이 끊기고 본인 기록은 지난 매장에 남음
  resign: (employeeId: number): Promise<void> =>
    api.post(`/me/profiles/${employeeId}/resign`).then(() => undefined),

  // 퇴사한 매장의 내 프로필 (본인 기록 열람용)
  pastProfiles: (): Promise<MyProfile[]> => api.get('/me/past-profiles').then((r) => r.data.data),

  // 내 프로필 하나의 급여 (퇴사한 매장 포함)
  profilePayroll: (employeeId: number, from: string, to: string): Promise<EmployeePayroll> =>
    api.get(`/me/profiles/${employeeId}/payroll`, { params: { from, to } }).then((r) => r.data.data),

  // 내 프로필 수정 (이름·포지션만)
  updateProfile: (employeeId: number, input: { name: string; position: string | null }): Promise<MyProfile> =>
    api.put(`/me/profiles/${employeeId}`, input).then((r) => r.data.data),

  joinRequests: (): Promise<MyJoinRequest[]> => api.get('/me/join-requests').then((r) => r.data.data),

  cancelJoinRequest: (id: number): Promise<void> => api.delete(`/me/join-requests/${id}`).then(() => undefined),

  searchStores: (q: string): Promise<StoreSearchResult[]> =>
    api.get('/stores/search', { params: { q } }).then((r) => r.data.data),

  requestJoin: (storeId: number): Promise<MyJoinRequest> =>
    api.post(`/stores/${storeId}/join-requests`).then((r) => r.data.data),

  // 근무자 본인의 해당 매장 급여(예상/확정) - 서버 집계
  myPayroll: (storeId: number, from: string, to: string): Promise<EmployeePayroll> =>
    api.get('/me/payroll', { params: { storeId, from, to } }).then((r) => r.data.data),
}
