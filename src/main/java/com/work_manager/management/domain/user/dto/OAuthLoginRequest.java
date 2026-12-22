package com.work_manager.management.domain.user.dto;

import jakarta.validation.constraints.NotBlank;

// 카카오가 화면으로 돌려준 1회용 인가 코드
public record OAuthLoginRequest(
        @NotBlank(message = "인가 코드가 없습니다.")
        String code
) {}
