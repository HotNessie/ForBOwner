package com.work_manager.management.domain.community.entity;

// 피드 항목이 푸시될 대상 범위
public enum PushScope {
    NONE,          // 푸시 안 함 (피드에만 기록)
    OWNER_ONLY,    // 사장에게만
    OTHER_MEMBERS, // 작성자 제외 다른 멤버들
    ALL_MEMBERS,   // 매장 전체 멤버
    TARGET_ONLY    // 특정 대상 1명 (대타 쪽지 등)
}
