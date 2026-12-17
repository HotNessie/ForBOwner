package com.work_manager.management.domain.store.service;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.store.dto.StoreRequest;
import com.work_manager.management.domain.store.dto.StoreResponse;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.repository.StoreRepository;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StoreService {

  private final StoreRepository storeRepository;
  private final EmployeeRepository employeeRepository;
  private final StoreDeletionService storeDeletionService;

  // 내 매장 목록 조회
  public List<StoreResponse> getMyStores(User owner) {
    return storeRepository.findAllByOwner(owner).stream()
        .map(StoreResponse::from)
        .toList();
  }

  // 매장 단건 조회 (본인 소유 검증 포함)
  public StoreResponse getStore(Long storeId, User owner) {
    return StoreResponse.from(findOwnedStore(storeId, owner));
  }

  // 매장 등록. 사장도 근무자로 참여하므로 사장 본인의 Employee(LINKED)를 함께 생성
  @Transactional
  public StoreResponse createStore(StoreRequest request, User owner) {
    Store store = Store.builder()
        .name(request.name())
        .address(request.address())
        .phone(request.phone())
        .defaultHourlyWage(request.defaultHourlyWage())
        .owner(owner)
        .build();
    Store saved = storeRepository.save(store);

    // 사장 본인을 근무자로 등록 (본인 근무 배정·교대/대타 신청이 가능해짐)
    Employee ownerProfile = Employee.builder()
        .store(saved)
        .name(owner.getName())
        .phone(owner.getPhone())
        .linkedUser(owner)
        .linkStatus(LinkStatus.LINKED)
        .hiredOn(java.time.LocalDate.now())
        .build();
    employeeRepository.save(ownerProfile);

    return StoreResponse.from(saved);
  }

  // 매장 정보 수정
  @Transactional
  public StoreResponse updateStore(Long storeId, StoreRequest request, User owner) {
    Store store = findOwnedStore(storeId, owner);
    store.update(request.name(), request.address(), request.phone(), request.defaultHourlyWage());
    return StoreResponse.from(store);
  }

  // 매장 완전 삭제 (근무·급여·피드·레시피·재고 등 매장 데이터 전부)
  @Transactional
  public void deleteStore(Long storeId, User owner) {
    storeDeletionService.delete(findOwnedStore(storeId, owner));
  }

  // 본인 소유 매장인지 검증하는 공통 메서드 (다른 서비스에서도 재사용)
  public Store findOwnedStore(Long storeId, User owner) {
    return storeRepository.findByIdAndOwner(storeId, owner)
        .orElseThrow(() -> new CustomException(ErrorCode.STORE_NOT_FOUND));
  }

  // 매장 멤버(사장 또는 LINKED 근무자) 접근 검증. 근무자도 참여하는 커뮤니티 등에서 사용
  public Store findAccessibleStore(Long storeId, User user) {
    Store store = storeRepository.findById(storeId)
        .orElseThrow(() -> new CustomException(ErrorCode.STORE_NOT_FOUND));
    boolean isOwner = store.getOwner().getId().equals(user.getId());
    boolean isMember = employeeRepository.existsByStoreAndLinkedUserAndLinkStatus(
        store, user, LinkStatus.LINKED);
    if (!isOwner && !isMember) {
      throw new CustomException(ErrorCode.STORE_ACCESS_DENIED);
    }
    return store;
  }
}
