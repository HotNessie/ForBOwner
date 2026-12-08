package com.work_manager.management.domain.employee.dto;

import jakarta.validation.constraints.NotBlank;

// 근무자 본인의 프로필 수정 (이름·포지션만. 시급·입사일은 사장만 수정)
public record MyProfileUpdateRequest(
        @NotBlank(message = "이름은 필수입니다.")
        String name,

        String position
) {}
