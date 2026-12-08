package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.EmployeeStatus;
import com.work_manager.management.domain.employee.entity.LinkStatus;

public record EmployeeResponse(
        Long id,
        String name,
        String phone,
        Integer hourlyWage,
        String position,
        java.time.LocalDate hiredOn,
        java.time.LocalDate resignedOn,
        EmployeeStatus status,
        LinkStatus linkStatus  // 계정 연동 상태 (UNLINKED/LINKED)
) {
    public static EmployeeResponse from(Employee employee) {
        return new EmployeeResponse(
                employee.getId(),
                employee.getName(),
                employee.getPhone(),
                employee.getHourlyWage(),
                employee.getPosition(),
                employee.getHiredOn(),
                employee.getResignedOn(),
                employee.getStatus(),
                employee.getLinkStatus()
        );
    }
}
