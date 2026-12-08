package com.work_manager.management.domain.inventory.repository;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.inventory.entity.InventoryItemAlias;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InventoryItemAliasRepository extends JpaRepository<InventoryItemAlias, Long> {

    // 매장 전체 별칭 (품목 목록 응답에 붙이기용 - 품목마다 조회하지 않고 한 번에)
    List<InventoryItemAlias> findAllByStore(Store store);

    List<InventoryItemAlias> findAllByItem(InventoryItem item);

    boolean existsByStoreAndNormalized(Store store, String normalized);

    Optional<InventoryItemAlias> findByIdAndItem(Long id, InventoryItem item);

    // 품목 삭제 시 별칭 먼저 정리
    void deleteAllByItem(InventoryItem item);
}
