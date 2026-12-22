package com.work_manager.management.domain.user.dto;

import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.entity.SocialProvider;
import com.work_manager.management.domain.user.entity.UserRole;

import java.util.List;

// 로그인한 유저 본인 정보 (프론트 역할 분기·프로필 표시용)
public record UserInfoResponse(
        Long id,
        String email,
        String name,
        String phone,
        UserRole role,
        boolean hasPassword,                 // 이메일·비밀번호 로그인 가능 여부 (탈퇴 확인 방식 분기)
        List<SocialProvider> socialProviders // 연결된 소셜 로그인
) {
    public static UserInfoResponse from(User user, List<SocialProvider> socialProviders) {
        return new UserInfoResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPhone(),
                user.getRole(),
                user.hasPassword(),
                socialProviders
        );
    }
}
