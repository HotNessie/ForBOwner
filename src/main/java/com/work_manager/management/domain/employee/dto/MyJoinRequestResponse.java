package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.employee.entity.StoreJoinRequest;

import java.time.LocalDateTime;

// 근무자가 보는 내 연동 요청 (승인 대기 중)
public record MyJoinRequestResponse(
        Long id,
        Long storeId,
        String storeName,
        String storeAddress,
        LocalDateTime requestedAt
) {
    public static MyJoinRequestResponse from(StoreJoinRequest r) {
        return new MyJoinRequestResponse(r.getId(), r.getStore().getId(), r.getStore().getName(),
                r.getStore().getAddress(), r.getCreatedAt());
    }
}
