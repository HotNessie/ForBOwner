package com.work_manager.management.domain.purchase.repository;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.purchase.entity.PurchaseOrder;
import com.work_manager.management.domain.purchase.entity.PurchaseStatus;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
  List<PurchaseOrder> findAllByStoreOrderByOrderedDateDesc(Store store);

  List<PurchaseOrder> findAllByStoreAndStatusOrderByOrderedDateDesc(Store store, PurchaseStatus status);

  Optional<PurchaseOrder> findByIdAndStore(Long id, Store store);

  // 예측용 - 특정 품목의 발주 이력 (발주 주기·양·리드타임 분석)
  List<PurchaseOrder> findAllByStoreAndInventoryItemOrderByOrderedDateAsc(Store store, InventoryItem inventoryItem);
}
