package com.work_manager.management.domain.community.entity;

public enum SwapType {
    SUBSTITUTE, // 대타 - 요청자의 근무를 대상자가 대신 (단방향). SUBSTITUTE override 1개
    EXCHANGE    // 교대 - 요청자와 대상자가 서로 다른 날 근무를 맞바꿈. SUBSTITUTE override 2개
}
