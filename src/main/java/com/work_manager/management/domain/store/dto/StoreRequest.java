package com.work_manager.management.domain.store.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record StoreRequest(
        @NotBlank(message = "매장 이름은 필수입니다.")
        String name,

        String address,

        String phone,

        // 기본 시급 (선택). 연동 승인으로 새로 만드는 근무자 프로필의 시급
        @Positive(message = "시급은 양수여야 합니다.")
        Integer defaultHourlyWage
) {}
