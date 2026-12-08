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

    // 이 계정의 모든 프로필 (현재 매장 + 퇴사한 매장). 회원 탈퇴 처리용
    List<Employee> findAllByLinkedUser(User linkedUser);

    List<Employee> findAllByLinkedUserAndLinkStatus(User linkedUser, LinkStatus linkStatus);

    List<Employee> findAllByLinkedUserAndStatusOrderByResignedOnDesc(User linkedUser, EmployeeStatus status);

    // 현재 멤버인 매장의 내 프로필들 (퇴사한 매장 제외)
    default List<Employee> findAllMemberProfiles(User user) {
        return findAllByLinkedUserAndLinkStatus(user, LinkStatus.LINKED);
    }

    // 퇴사한 매장의 내 프로필들 (본인 기록 열람용, 최근 퇴사 순)
    default List<Employee> findAllResignedProfiles(User user) {
        return findAllByLinkedUserAndStatusOrderByResignedOnDesc(user, EmployeeStatus.INACTIVE);
    }

    // 이 유저가 해당 매장의 연동(LINKED) 근무자인지 (매장 멤버 접근 권한 검증용)
    boolean existsByStoreAndLinkedUserAndLinkStatus(Store store, User linkedUser, LinkStatus linkStatus);

    Optional<Employee> findByStoreAndLinkedUserAndLinkStatus(Store store, User linkedUser, LinkStatus linkStatus);

    // 이 매장에서 현재 멤버인 내 프로필 (퇴사 후 재입사하면 같은 매장에 프로필이 둘일 수 있어 LINKED만 본다)
    default Optional<Employee> findMemberProfile(Store store, User user) {
        return findByStoreAndLinkedUserAndLinkStatus(store, user, LinkStatus.LINKED);
    }

    // 매장의 연동(LINKED) 근무자들 (푸시 대상·멤버 목록 구성용)
    List<Employee> findAllByStoreAndLinkStatus(Store store, LinkStatus linkStatus);
}
