package com.work_manager.management.domain.employee.dto;

import com.work_manager.management.domain.store.entity.Store;

// 근무자의 매장 검색 결과. 같은 이름의 매장을 구분하도록 주소를 함께 보여준다
public record StoreSearchResponse(
        Long storeId,
        String name,
        String address,
        JoinState state // 이 검색자 기준 상태
) {
    public enum JoinState {
        NONE,      // 요청 가능
        REQUESTED, // 이미 요청함 (승인 대기)
        MEMBER     // 이미 연동됨 또는 내 매장
    }

    public static StoreSearchResponse of(Store store, JoinState state) {
        return new StoreSearchResponse(store.getId(), store.getName(), store.getAddress(), state);
    }
}
