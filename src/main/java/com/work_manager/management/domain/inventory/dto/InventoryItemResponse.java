package com.work_manager.management.domain.inventory.dto;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.inventory.entity.InventoryItemAlias;
import com.work_manager.management.domain.inventory.entity.InventoryMode;

import java.util.List;

public record InventoryItemResponse(
        Long id,
        String name,
        InventoryMode mode,
        String category,
        String supplier,
        String unit,
        Double quantity,
        String memo,
        List<AliasResponse> aliases // 이 품목에 연결된 별칭들
) {
    public record AliasResponse(Long id, String alias) {
        public static AliasResponse from(InventoryItemAlias a) {
            return new AliasResponse(a.getId(), a.getAlias());
        }
    }

    public static InventoryItemResponse from(InventoryItem item, List<InventoryItemAlias> aliases) {
        return new InventoryItemResponse(
                item.getId(),
                item.getName(),
                item.getMode(),
                item.getCategory(),
                item.getSupplier(),
                item.getUnit(),
                item.getQuantity(),
                item.getMemo(),
                aliases.stream().map(AliasResponse::from).toList()
        );
    }

    // 별칭이 없는(방금 생성한) 품목용
    public static InventoryItemResponse from(InventoryItem item) {
        return from(item, List.of());
    }
}
