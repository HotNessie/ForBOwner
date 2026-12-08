package com.work_manager.management.domain.user.entity;

public enum UserRole {
    OWNER,    // 사장님 - 매장 등록/관리
    EMPLOYEE  // 근무자 - 매장을 검색해 연동 요청, 사장 승인 후 소속 (여러 매장 가능)
}
