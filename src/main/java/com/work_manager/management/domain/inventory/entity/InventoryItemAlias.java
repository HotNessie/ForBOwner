package com.work_manager.management.domain.inventory.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 품목 별칭. 발주 입력 시 부르는 이름이 달라도(예: "서울우유 1L" → "우유") 같은 품목으로 모아
// 발주 이력이 한 품목에 쌓이게 한다 (품목이 이름별로 갈라지면 발주 예측이 망가짐)
// 같은 매장 안에서 같은 별칭(정규화 기준)은 한 품목에만 붙는다 → (store_id, normalized) 유니크
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(
        name = "uk_inventory_alias_store_normalized", columnNames = {"store_id", "normalized"}))
public class InventoryItemAlias extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "inventory_item_id", nullable = false)
    private InventoryItem item;

    @Column(nullable = false)
    private String alias; // 사용자가 입력한 그대로 (표시용)

    @Column(nullable = false)
    private String normalized; // 비교용 (공백 제거 + 소문자)

    // 이름 비교 규칙: 공백 무시, 대소문자 무시. "서울 우유" == "서울우유"
    public static String normalize(String name) {
        return name == null ? "" : name.replaceAll("\\s+", "").toLowerCase();
    }
}
