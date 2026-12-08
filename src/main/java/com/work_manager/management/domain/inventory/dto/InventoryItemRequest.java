package com.work_manager.management.domain.inventory.dto;

import jakarta.validation.constraints.NotBlank;

// 상세(DETAIL) 등록/수정 요청. 보유 수량은 사용자 입력을 받지 않는 내부 데이터라 여기 없음
public record InventoryItemRequest(
        @NotBlank(message = "품목 이름은 필수입니다.")
        String name,

        String category,

        String supplier, // 발주처

        String unit,     // kg, 개, 박스 등

        String memo
) {}
