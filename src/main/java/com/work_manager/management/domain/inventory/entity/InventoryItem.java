package com.work_manager.management.domain.inventory.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 재고 품목. mode로 간편/상세를 구분한다
//  - SIMPLE: name만 채워짐 (텍스트 뭉텅이로 여러 개 일괄 등록)
//  - DETAIL: category/supplier/unit/quantity 등 세부 정보 포함
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class InventoryItem extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private InventoryMode mode;

    // --- 아래는 DETAIL 모드에서만 채워짐 ---

    private String category;   // 분류 (예: 원재료, 부자재)

    private String supplier;   // 발주처

    private String unit;       // 단위 (kg, 개, 박스 등)

    // 보유 수량 - 사용자 입력을 받지 않는 내부 데이터 (추후 발주·소모 이력으로 보유량 "예측"에 사용 예정)
    private Double quantity;

    private String memo;

    // 사용자 수정. 보유 수량(quantity)은 내부 데이터라 여기서 건드리지 않는다
    public void update(String name, String category, String supplier, String unit, String memo) {
        this.name = name;
        this.category = category;
        this.supplier = supplier;
        this.unit = unit;
        this.memo = memo;
    }

}
