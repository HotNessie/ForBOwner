package com.work_manager.management.domain.store.dto;

import com.work_manager.management.domain.store.entity.Store;

import java.time.LocalDateTime;

public record StoreResponse(
        Long id,
        String name,
        String address,
        String phone,
        Integer defaultHourlyWage,
        LocalDateTime createdAt
) {
    public static StoreResponse from(Store store) {
        return new StoreResponse(
                store.getId(),
                store.getName(),
                store.getAddress(),
                store.getPhone(),
                store.getDefaultHourlyWage(),
                store.getCreatedAt()
        );
    }
}
