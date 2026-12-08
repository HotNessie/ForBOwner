package com.work_manager.management.domain.employee.repository;

import com.work_manager.management.domain.employee.entity.StoreJoinRequest;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StoreJoinRequestRepository extends JpaRepository<StoreJoinRequest, Long> {

  boolean existsByStoreAndUser(Store store, User user);

  // 사장이 보는 매장의 대기 요청 (오래된 순)
  @EntityGraph(attributePaths = "user")
  List<StoreJoinRequest> findAllByStoreOrderByIdAsc(Store store);

  // 근무자가 보는 내 대기 요청
  @EntityGraph(attributePaths = "store")
  List<StoreJoinRequest> findAllByUserOrderByIdDesc(User user);

  Optional<StoreJoinRequest> findByIdAndStore(Long id, Store store);

  Optional<StoreJoinRequest> findByIdAndUser(Long id, User user);

  void deleteAllByUser(User user);
}
