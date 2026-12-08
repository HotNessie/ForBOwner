package com.work_manager.management.domain.employee.entity;

// 근무자 프로필과 계정의 연동 상태
// 연동 요청은 StoreJoinRequest로 따로 두고, 사장이 승인하면 프로필이 바로 LINKED가 된다
public enum LinkStatus {
    UNLINKED, // 연동된 계정 없음 (사장이 미리 만든 프로필, 또는 연동 해제·탈퇴)
    LINKED    // 계정과 연결됨 → 이 계정으로 매장에 접근
}
