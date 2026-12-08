import { api } from '../lib/axios'

export type EmployeeStatus = 'ACTIVE' | 'INACTIVE'
export type LinkStatus = 'UNLINKED' | 'LINKED'

export interface Employee {
  id: number
  name: string
  phone: string | null
  hourlyWage: number | null
  position: string | null
  hiredOn: string | null // 입사일 "2026-09-22"
  resignedOn: string | null // 퇴사일 (재직 중이면 null)
  status: EmployeeStatus
  linkStatus: LinkStatus
}

export interface EmployeeInput {
  name: string
  phone?: string | null
  hourlyWage?: number | null
  position?: string | null
  hiredOn?: string | null // 입사일 (수정 시 보내면 바뀜)
  // 수정에서 시급을 바꿨을 때: 새 시급을 적용할 첫 근무일 (없으면 서버가 오늘로)
  wageEffectiveFrom?: string | null
}

export const employeeApi = {
  list: (storeId: number, all = false): Promise<Employee[]> =>
    api.get(`/stores/${storeId}/employees`, { params: { all } }).then((r) => r.data.data),

  create: (storeId: number, input: EmployeeInput): Promise<Employee> =>
    api.post(`/stores/${storeId}/employees`, input).then((r) => r.data.data),

  update: (storeId: number, id: number, input: EmployeeInput): Promise<Employee> =>
    api.put(`/stores/${storeId}/employees/${id}`, input).then((r) => r.data.data),

  deactivate: (storeId: number, id: number): Promise<void> =>
    api.delete(`/stores/${storeId}/employees/${id}`).then(() => undefined),

  // 계정 연동 해제 (프로필·근무 기록은 남음)
  unlink: (storeId: number, id: number): Promise<void> =>
    api.post(`/stores/${storeId}/employees/${id}/unlink`).then(() => undefined),
}

// 근무자가 보낸 매장 연동 요청 (사장이 보는 것)
export interface JoinRequest {
  id: number
  userId: number
  name: string
  email: string
  phone: string | null
  requestedAt: string
}

export const joinRequestApi = {
  list: (storeId: number): Promise<JoinRequest[]> =>
    api.get(`/stores/${storeId}/join-requests`).then((r) => r.data.data),

  // employeeId: 연결할 기존 프로필. null이면 계정 이름으로 새 프로필 생성 (시급 = 매장 기본 시급)
  approve: (storeId: number, id: number, employeeId: number | null) =>
    api.post(`/stores/${storeId}/join-requests/${id}/approve`, { employeeId }).then((r) => r.data.data),

  reject: (storeId: number, id: number): Promise<void> =>
    api.post(`/stores/${storeId}/join-requests/${id}/reject`).then(() => undefined),
}
