package com.work_manager.management.domain.purchase.dto;

import com.work_manager.management.domain.purchase.entity.PurchaseOrder;
import com.work_manager.management.domain.purchase.entity.PurchaseStatus;

import java.time.LocalDate;

public record PurchaseOrderResponse(
        Long id,
        Long inventoryItemId,
        String inventoryItemName,
        String supplier,        // 재고 품목의 발주처 (입고 대기 발주처별 묶음용)
        String unit,            // 재고 품목의 단위
        Double quantity,
        LocalDate orderedDate,
        LocalDate receivedDate,
        PurchaseStatus status,
        Long leadTimeDays,      // 발주~입고 일수 (입고 전이면 null)
        String memo
) {
    public static PurchaseOrderResponse from(PurchaseOrder o) {
        return new PurchaseOrderResponse(
                o.getId(),
                o.getInventoryItem().getId(),
                o.getInventoryItem().getName(),
                o.getInventoryItem().getSupplier(),
                o.getInventoryItem().getUnit(),
                o.getQuantity(),
                o.getOrderedDate(),
                o.getReceivedDate(),
                o.getStatus(),
                o.getLeadTimeDays(),
                o.getMemo()
        );
    }
}
