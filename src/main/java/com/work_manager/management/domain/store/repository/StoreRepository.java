package com.work_manager.management.domain.store.repository;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoreRepository extends JpaRepository<Store, Long> {
    List<Store> findAllByOwner(User owner);
    boolean existsByOwner(User owner);
    Optional<Store> findByIdAndOwner(Long id, User owner);

    // 근무자의 매장 검색: 매장명에 검색어가 들어간 매장 (대소문자 무시, 이름순 최대 20개)
    List<Store> findTop20ByNameContainingIgnoreCaseOrderByNameAsc(String name);
}
