package com.work_manager.management.domain.employee.service;

import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.event.StoreActivityEvent;
import com.work_manager.management.domain.community.push.PushNotificationService;
import com.work_manager.management.domain.employee.dto.JoinRequestResponse;
import com.work_manager.management.domain.employee.dto.MyJoinRequestResponse;
import com.work_manager.management.domain.employee.dto.MyProfileResponse;
import com.work_manager.management.domain.employee.dto.MyProfileUpdateRequest;
import com.work_manager.management.domain.employee.dto.StoreSearchResponse;
import com.work_manager.management.domain.employee.dto.StoreSearchResponse.JoinState;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.EmployeeStatus;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.employee.entity.StoreJoinRequest;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.employee.repository.StoreJoinRequestRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.repository.StoreRepository;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import com.work_manager.management.global.util.KoreaTime;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

// 근무자 계정(User)과 매장 프로필(Employee)의 연동
//  1) 근무자가 매장명으로 검색 (주소로 구분) → 연동 요청
//  2) 사장이 승인: 미리 만든 프로필에 연결하거나, 없으면 프로필을 새로 만든다 (시급 = 매장 기본 시급)
//  3) 퇴사하면 매장 접근만 끊긴다 (linkedUser는 남아 본인 기록 열람 가능)
//  4) 회원 탈퇴는 계정 연결을 지운다 (프로필·근무 기록은 매장에 남음)
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmployeeLinkService {

  private final EmployeeRepository employeeRepository;
  private final StoreJoinRequestRepository joinRequestRepository;
  private final StoreRepository storeRepository;
  private final StoreService storeService;
  private final PushNotificationService pushNotificationService;
  private final ApplicationEventPublisher publisher;

  // ---- 근무자 ----

  // 매장 검색 (매장명 포함 검색). 결과마다 내 상태(요청 가능/대기 중/이미 멤버)를 함께 준다
  public List<StoreSearchResponse> searchStores(String query, User user) {
    String q = query == null ? "" : query.trim();
    if (q.isEmpty()) {
      return List.of();
    }
    Set<Long> memberOf = employeeRepository.findAllMemberProfiles(user).stream()
        .map(e -> e.getStore().getId())
        .collect(Collectors.toSet());
    Set<Long> requested = joinRequestRepository.findAllByUserOrderByIdDesc(user).stream()
        .map(r -> r.getStore().getId())
        .collect(Collectors.toSet());
    return storeRepository.findTop20ByNameContainingIgnoreCaseOrderByNameAsc(q).stream()
        .map(s -> StoreSearchResponse.of(s,
            isOwner(s, user) || memberOf.contains(s.getId()) ? JoinState.MEMBER
                : requested.contains(s.getId()) ? JoinState.REQUESTED
                    : JoinState.NONE))
        .toList();
  }

  // 연동 요청 → 사장에게 푸시 (사람의 응답이 필요한 일이라 푸시 대상)
  @Transactional
  public MyJoinRequestResponse requestJoin(Long storeId, User user) {
    Store store = storeRepository.findById(storeId)
        .orElseThrow(() -> new CustomException(ErrorCode.STORE_NOT_FOUND));
    if (isOwner(store, user) || employeeRepository.findMemberProfile(store, user).isPresent()) {
      throw new CustomException(ErrorCode.ALREADY_STORE_MEMBER);
    }
    if (joinRequestRepository.existsByStoreAndUser(store, user)) {
      throw new CustomException(ErrorCode.ALREADY_JOIN_REQUESTED);
    }
    StoreJoinRequest saved = joinRequestRepository.save(StoreJoinRequest.builder()
        .store(store)
        .user(user)
        .build());
    pushNotificationService.notifyUser(store.getOwner(), store.getName(), user.getName() + "님이 매장 연동을 요청했어요");
    return MyJoinRequestResponse.from(saved);
  }

  public List<MyJoinRequestResponse> getMyJoinRequests(User user) {
    return joinRequestRepository.findAllByUserOrderByIdDesc(user).stream()
        .map(MyJoinRequestResponse::from)
        .toList();
  }

  // 내 요청 취소
  @Transactional
  public void cancelJoinRequest(Long requestId, User user) {
    joinRequestRepository.delete(joinRequestRepository.findByIdAndUser(requestId, user)
        .orElseThrow(() -> new CustomException(ErrorCode.JOIN_REQUEST_NOT_FOUND)));
  }

  // 내가 현재 멤버인 매장 프로필 목록 (다중 매장)
  public List<MyProfileResponse> getMyProfiles(User user) {
    return employeeRepository.findAllMemberProfiles(user).stream()
        .map(MyProfileResponse::from)
        .toList();
  }

  // 퇴사한 매장의 내 프로필 목록 (본인 근무·급여 기록 열람용)
  public List<MyProfileResponse> getMyPastProfiles(User user) {
    return employeeRepository.findAllResignedProfiles(user).stream()
        .map(MyProfileResponse::from)
        .toList();
  }

  // 내 프로필 수정 (이름·포지션만. 현재 멤버인 매장만)
  @Transactional
  public MyProfileResponse updateMyProfile(Long employeeId, MyProfileUpdateRequest request, User user) {
    Employee me = findMyProfile(employeeId, user)
        .filter(e -> e.getLinkStatus() == LinkStatus.LINKED)
        .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));
    me.updateBySelf(request.name().trim(), blankToNull(request.position()));
    return MyProfileResponse.from(me);
  }

  // ---- 사장 ----

  public List<JoinRequestResponse> getJoinRequests(Long storeId, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    return joinRequestRepository.findAllByStoreOrderByIdAsc(store).stream()
        .map(JoinRequestResponse::from)
        .toList();
  }

  // 승인: employeeId가 있으면 그 프로필에 연결, 없으면 새 프로필 생성 → 요청 삭제 + 합류 피드
  @Transactional
  public MyProfileResponse approve(Long storeId, Long requestId, Long employeeId, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    StoreJoinRequest request = findRequest(requestId, store);
    User user = request.getUser();
    if (employeeRepository.findMemberProfile(store, user).isPresent()) {
      throw new CustomException(ErrorCode.ALREADY_STORE_MEMBER);
    }

    Employee employee;
    if (employeeId != null) {
      employee = employeeRepository.findByIdAndStore(employeeId, store)
          .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));
      if (employee.getLinkStatus() == LinkStatus.LINKED || employee.getStatus() != EmployeeStatus.ACTIVE) {
        throw new CustomException(ErrorCode.INVALID_LINK_STATUS);
      }
    } else {
      employee = employeeRepository.save(Employee.builder()
          .store(store)
          .name(user.getName())
          .phone(user.getPhone())
          .hourlyWage(store.getDefaultHourlyWage())
          .hiredOn(KoreaTime.today())
          .build());
    }
    employee.link(user);
    joinRequestRepository.delete(request);

    publisher.publishEvent(new StoreActivityEvent(store, user, SystemEventType.MEMBER_JOINED,
        employee.getName() + "님이 매장에 합류했어요"));
    pushNotificationService.notifyUser(user, store.getName(), "매장 연동이 승인됐어요");
    return MyProfileResponse.from(employee);
  }

  @Transactional
  public void reject(Long storeId, Long requestId, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    joinRequestRepository.delete(findRequest(requestId, store));
  }

  // ---- 내부 ----

  // 이 계정의 프로필(현재·퇴사 모두)인지 확인해서 조회
  public java.util.Optional<Employee> findMyProfile(Long employeeId, User user) {
    return employeeRepository.findById(employeeId)
        .filter(e -> e.getLinkedUser() != null && e.getLinkedUser().getId().equals(user.getId()));
  }

  private StoreJoinRequest findRequest(Long requestId, Store store) {
    return joinRequestRepository.findByIdAndStore(requestId, store)
        .orElseThrow(() -> new CustomException(ErrorCode.JOIN_REQUEST_NOT_FOUND));
  }

  private static boolean isOwner(Store store, User user) {
    return store.getOwner().getId().equals(user.getId());
  }

  private static String blankToNull(String s) {
    return s == null || s.isBlank() ? null : s.trim();
  }
}