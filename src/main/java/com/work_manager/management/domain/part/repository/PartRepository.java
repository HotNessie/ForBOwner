package com.work_manager.management.domain.part.repository;

import com.work_manager.management.domain.part.entity.Part;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PartRepository extends JpaRepository<Part, Long> {
    List<Part> findAllByStoreOrderByDisplayOrderAscStartTimeAsc(Store store);
    Optional<Part> findByIdAndStore(Long id, Store store);
}
