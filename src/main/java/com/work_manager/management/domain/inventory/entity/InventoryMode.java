package com.work_manager.management.domain.inventory.entity;

public enum InventoryMode {
    SIMPLE, // 간편 - 이름만. 텍스트 뭉텅이로 여러 개 한 번에 등록
    DETAIL  // 상세 - 발주처/단위/수량 등 세부 정보 포함, 하나씩 등록
}
