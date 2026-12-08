package com.work_manager.management.domain.preplist.repository;

import com.work_manager.management.domain.preplist.entity.PrepList;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PrepListRepository extends JpaRepository<PrepList, Long> {
  // 완료 여부로 필터링 가능. completed=null이면 전체 조회
  List<PrepList> findAllByStoreOrderByPriorityAscCreatedAtDesc(Store store);

  List<PrepList> findAllByStoreAndCompletedOrderByPriorityAscCreatedAtDesc(Store store, boolean completed);

  Optional<PrepList> findByIdAndStore(Long id, Store store);

  // 이월: 할 날짜가 지났거나(또는 비어 있는) 미완료 항목을 오늘로 옮긴다. 전 매장 대상 벌크 UPDATE
  // (영속성 컨텍스트를 거치지 않으므로 실행 후 컨텍스트를 비워 낡은 값이 남지 않게 함)
  // 호출하는 쪽 경로(스케줄러·기동 이벤트)와 무관하게 쓰기 트랜잭션 보장
  @Transactional
  @Modifying(clearAutomatically = true)
  @Query("UPDATE PrepList p SET p.dueDate = :today "
      + "WHERE p.completed = false AND (p.dueDate IS NULL OR p.dueDate < :today)")
  int rollOverUnfinished(@Param("today") LocalDate today);
}
