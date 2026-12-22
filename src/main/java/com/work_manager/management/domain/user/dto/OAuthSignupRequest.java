package com.work_manager.management.domain.user.dto;

import com.work_manager.management.domain.user.entity.UserRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// 소셜 가입 마무리: 가입 토큰 + 화면에서 고른 역할·이름
public record OAuthSignupRequest(
        @NotBlank(message = "가입 토큰이 없습니다.")
        String signupToken,

        @NotBlank(message = "이름은 필수입니다.")
        @Size(max = 30, message = "이름은 30자 이하로 입력하세요.")
        String name,

        @NotNull(message = "역할은 필수입니다. (OWNER 또는 EMPLOYEE)")
        UserRole role
) {}
