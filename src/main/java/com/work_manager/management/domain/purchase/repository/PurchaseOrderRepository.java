package com.work_manager.management.domain.purchase.repository;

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

}
