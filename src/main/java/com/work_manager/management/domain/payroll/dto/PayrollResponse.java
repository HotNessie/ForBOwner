package com.work_manager.management.domain.payroll.dto;

import java.time.LocalDate;
import java.util.List;

// 급여 집계 결과. 예상(스케줄 기반)과 확정(실제 근무 기반)을 나란히 제공
public record PayrollResponse(
        LocalDate from,
        LocalDate to,
        long totalExpectedWage, // 매장 예상 급여 합계 (예정 시간 기반)
        long totalActualWage,   // 매장 확정 급여 합계 (근무 완료된 실제 시간 기반)
        List<EmployeePayroll> employees
) {
    public record EmployeePayroll(
            Long employeeId,
            String employeeName,
            Integer hourlyWage,     // 시급 (미설정이면 null → 급여 0으로 계산)

            // 예상 (근무 스케줄 기반)
            long scheduledMinutes,
            long expectedWage,

            // 확정 (실제 근무 내역 기반)
            long workedMinutes,
            long actualWage,
            int workLogCount
    ) {}
}
