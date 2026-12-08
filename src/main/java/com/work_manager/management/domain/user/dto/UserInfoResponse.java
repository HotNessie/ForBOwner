package com.work_manager.management.domain.user.dto;

import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.entity.UserRole;

// 로그인한 유저 본인 정보 (프론트 역할 분기·프로필 표시용)
public record UserInfoResponse(
        Long id,
        String email,
        String name,
        String phone,
        UserRole role
) {
    public static UserInfoResponse from(User user) {
        return new UserInfoResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getPhone(),
                user.getRole()
        );
    }
}
