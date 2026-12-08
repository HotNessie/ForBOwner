package com.work_manager.management.domain.employee.repository;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.EmployeeStatus;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    List<Employee> findAllByStoreAndStatus(Store store, EmployeeStatus status);
    List<Employee> findAllByStore(Store store);
    Optional<Employee> findByIdAndStore(Long id, Store store);

    // 근무자 계정에 연동된 프로필 목록 (다중 매장 통합 조회용)
    List<Employee> findAllByLinkedUser(User linkedUser);

    // 이 유저가 해당 매장의 연동(LINKED) 근무자인지 (매장 멤버 접근 권한 검증용)
    boolean existsByStoreAndLinkedUserAndLinkStatus(Store store, User linkedUser, LinkStatus linkStatus);

    // 이 유저의 해당 매장 근무자 프로필 (커뮤니티에서 근무자 식별용)
    Optional<Employee> findByStoreAndLinkedUser(Store store, User linkedUser);

    // 매장의 연동(LINKED) 근무자들 (푸시 대상·멤버 목록 구성용)
    List<Employee> findAllByStoreAndLinkStatus(Store store, LinkStatus linkStatus);
}
