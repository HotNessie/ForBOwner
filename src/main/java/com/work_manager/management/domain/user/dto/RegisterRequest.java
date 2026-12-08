package com.work_manager.management.domain.user.dto;

import com.work_manager.management.domain.user.entity.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        @NotBlank(message = "이메일은 필수입니다.")
        String email,

        @NotBlank(message = "비밀번호는 필수입니다.")
        @Size(min = 8, message = "비밀번호는 8자 이상이어야 합니다.")
        String password,

        @NotBlank(message = "이름은 필수입니다.")
        String name,

        // 전화번호 - EMPLOYEE는 이 번호로 매장 프로필과 자동 매칭됨 (권장)
        String phone,

        @NotNull(message = "역할은 필수입니다. (OWNER 또는 EMPLOYEE)")
        UserRole role
) {}
