package com.work_manager.management.domain.inventory.repository;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InventoryItemRepository extends JpaRepository<InventoryItem, Long> {
    List<InventoryItem> findAllByStoreOrderByNameAsc(Store store);
    Optional<InventoryItem> findByIdAndStore(Long id, Store store);
}
