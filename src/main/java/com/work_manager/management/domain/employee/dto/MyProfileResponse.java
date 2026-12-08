package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.LinkStatus;

import java.time.LocalDate;

// 근무자 본인이 자신의 연동 프로필(매장별)을 조회할 때 쓰는 응답
public record MyProfileResponse(
        Long employeeId,
        Long storeId,
        String storeName,
        String storeAddress,
        String name,
        String position,
        Integer hourlyWage,
        LocalDate hiredOn,
        LocalDate resignedOn,
        LinkStatus linkStatus
) {
    public static MyProfileResponse from(Employee employee) {
        return new MyProfileResponse(
                employee.getId(),
                employee.getStore().getId(),
                employee.getStore().getName(),
                employee.getStore().getAddress(),
                employee.getName(),
                employee.getPosition(),
                employee.getHourlyWage(),
                employee.getHiredOn(),
                employee.getResignedOn(),
                employee.getLinkStatus()
        );
    }
}
