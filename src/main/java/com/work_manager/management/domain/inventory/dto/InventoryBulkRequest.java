package com.work_manager.management.domain.inventory.dto;

import jakarta.validation.constraints.NotBlank;

// 간편(SIMPLE) 일괄 등록 요청 - 텍스트 뭉텅이로 여러 품목을 한 번에
// 쉼표 또는 줄바꿈으로 구분. 예: "우유, 원두\n설탕, 컵"
public record InventoryBulkRequest(
        @NotBlank(message = "품목 텍스트는 필수입니다.")
        String rawText
) {}
