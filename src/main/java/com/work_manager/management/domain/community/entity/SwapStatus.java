package com.work_manager.management.domain.community.entity;

public enum SwapStatus {
    PENDING,  // 요청됨 (대상자 응답 대기)
    ACCEPTED, // 수락됨 (근무의 근무자가 바뀜)
    REJECTED  // 거절됨
}
