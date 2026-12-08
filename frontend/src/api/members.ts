import { api } from '../lib/axios'

// 매장 멤버(근무자) 최소 정보 - 대타/교대 대상 선택용
export interface Member {
  employeeId: number
  name: string
  position: string | null
}

export const memberApi = {
  list: (storeId: number): Promise<Member[]> =>
    api.get(`/stores/${storeId}/employees/members`).then((r) => r.data.data),
}
