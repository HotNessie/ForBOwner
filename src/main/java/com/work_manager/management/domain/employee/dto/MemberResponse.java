package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.employee.entity.Employee;

// 매장 멤버(근무자) 최소 정보. 동료가 대타/교대 대상 선택 시 사용 (시급 등 민감정보 제외)
public record MemberResponse(
        Long employeeId,
        String name,
        String position
) {
    public static MemberResponse from(Employee e) {
        return new MemberResponse(e.getId(), e.getName(), e.getPosition());
    }
}
