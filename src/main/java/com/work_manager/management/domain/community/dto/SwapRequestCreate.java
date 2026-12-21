package com.work_manager.management.domain.community.dto;

import jakarta.validation.constraints.NotNull;

// 대타 요청 생성 (요청자는 로그인 근무자 본인): 요청자의 근무(shiftId)를 대상자가 대신
public record SwapRequestCreate(
        @NotNull(message = "대상 근무자 ID는 필수입니다.")
        Long targetEmployeeId,

        @NotNull(message = "넘길 근무 ID는 필수입니다.")
        Long shiftId,

        String message
) {}
