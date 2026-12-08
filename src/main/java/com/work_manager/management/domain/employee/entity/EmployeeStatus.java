package com.work_manager.management.domain.employee.entity;

public enum EmployeeStatus {
    ACTIVE,   // 현재 근무 중인 알바생
    INACTIVE  // 퇴직/계약 종료된 알바생 (이력 보존을 위해 삭제하지 않음)
}
