import { api } from '../lib/axios'

// 근무자별 급여 (예상 = 스케줄 기반, 확정 = 실제 근무 기반)
export interface EmployeePayroll {
  employeeId: number
  employeeName: string
  hourlyWage: number | null
  scheduledMinutes: number
  expectedWage: number
  workedMinutes: number
  actualWage: number
  workLogCount: number
}

export interface Payroll {
  from: string
  to: string
  totalExpectedWage: number
  totalActualWage: number
  employees: EmployeePayroll[]
}

export const payrollApi = {
  // 매장 급여 집계 (사장 전용)
  get: (storeId: number, from: string, to: string): Promise<Payroll> =>
    api.get(`/stores/${storeId}/payroll`, { params: { from, to } }).then((r) => r.data.data),
}
