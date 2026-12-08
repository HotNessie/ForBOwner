package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.employee.entity.StoreJoinRequest;
import com.work_manager.management.domain.user.entity.User;

import java.time.LocalDateTime;

// 사장이 보는 연동 요청 (누가 요청했는지 알아볼 수 있게 계정 정보 포함)
public record JoinRequestResponse(
        Long id,
        Long userId,
        String name,
        String email,
        String phone,
        LocalDateTime requestedAt
) {
    public static JoinRequestResponse from(StoreJoinRequest r) {
        User u = r.getUser();
        return new JoinRequestResponse(r.getId(), u.getId(), u.getName(), u.getEmail(), u.getPhone(), r.getCreatedAt());
    }
}
