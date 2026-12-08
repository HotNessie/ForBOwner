package com.work_manager.management.domain.purchase.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

// 발주 등록/수정 요청
public record PurchaseOrderRequest(
        @NotNull(message = "재고 품목 ID는 필수입니다.")
        Long inventoryItemId,

        @NotNull(message = "발주량은 필수입니다.")
        @Positive(message = "발주량은 양수여야 합니다.")
        Double quantity,

        @NotNull(message = "발주일은 필수입니다.")
        LocalDate orderedDate,

        String memo
) {}
