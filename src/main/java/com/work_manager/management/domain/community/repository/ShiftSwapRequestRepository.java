package com.work_manager.management.domain.community.repository;

import com.work_manager.management.domain.community.entity.ShiftSwapRequest;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ShiftSwapRequestRepository extends JpaRepository<ShiftSwapRequest, Long> {

    Optional<ShiftSwapRequest> findByIdAndStore(Long id, Store store);

    // 내가 보냈거나 받은 교대 요청 (근무자 프로필 기준, 최신순)
    @Query("""
            SELECT s FROM ShiftSwapRequest s
            WHERE s.store = :store AND (s.requester = :employee OR s.target = :employee)
            ORDER BY s.id DESC
            """)
    List<ShiftSwapRequest> findMine(@Param("store") Store store, @Param("employee") Employee employee);
}
