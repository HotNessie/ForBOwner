package com.work_manager.management.domain.community.dto;

import com.work_manager.management.domain.community.entity.SwapType;
import jakarta.validation.constraints.NotNull;

// 근무 조정 요청 생성 (요청자는 로그인 근무자 본인)
//  - SUBSTITUTE(대타): 요청자의 근무(shiftId)를 대상자가 대신
//  - EXCHANGE(교대): 위에 더해 대상자의 근무(targetShiftId)와 맞바꿈
public record SwapRequestCreate(
        @NotNull(message = "요청 유형은 필수입니다. (SUBSTITUTE/EXCHANGE)")
        SwapType type,

        @NotNull(message = "대상 근무자 ID는 필수입니다.")
        Long targetEmployeeId,

        @NotNull(message = "넘길 근무 ID는 필수입니다.")
        Long shiftId,

        // 교대(EXCHANGE)일 때만 필요: 맞바꿀 대상자의 근무
        Long targetShiftId,

        String message
) {}
