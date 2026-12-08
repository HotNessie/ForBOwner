package com.work_manager.management.domain.preplist.service;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.service.EmployeeService;
import com.work_manager.management.domain.preplist.dto.PrepListRequest;
import com.work_manager.management.domain.preplist.dto.PrepListResponse;
import com.work_manager.management.domain.preplist.entity.PrepList;
import com.work_manager.management.domain.preplist.entity.PrepListPriority;
import com.work_manager.management.domain.preplist.repository.PrepListRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PrepListService {

  private final PrepListRepository prepListRepository;
  private final StoreService storeService;
  private final EmployeeService employeeService;

  // completed 파라미터로 미완료/완료/전체 필터링
  public List<PrepListResponse> getPrepLists(Long storeId, Boolean completed, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    if (completed != null) {
      return prepListRepository.findAllByStoreAndCompletedOrderByPriorityAscCreatedAtDesc(store, completed).stream()
          .map(PrepListResponse::from)
          .toList();
    }
    return prepListRepository.findAllByStoreOrderByPriorityAscCreatedAtDesc(store).stream()
        .map(PrepListResponse::from)
        .toList();
  }

  @Transactional
  public PrepListResponse createPrepList(Long storeId, PrepListRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Employee assignedTo = resolveEmployee(request.assignedToEmployeeId(), store);

    PrepList prepList = PrepList.builder()
        .store(store)
        .title(request.title())
        // 할 날짜 미지정이면 오늘
        .dueDate(request.dueDate() != null ? request.dueDate() : LocalDate.now(PrepListRolloverJob.ZONE))
        .priority(request.priority() != null ? request.priority() : PrepListPriority.MEDIUM)
        .assignedTo(assignedTo)
        .build();
    return PrepListResponse.from(prepListRepository.save(prepList));
  }

  @Transactional
  public PrepListResponse updatePrepList(Long storeId, Long prepListId, PrepListRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PrepList prepList = findPrepListInStore(prepListId, store);
    Employee assignedTo = resolveEmployee(request.assignedToEmployeeId(), store);
    PrepListPriority priority = request.priority() != null ? request.priority() : prepList.getPriority();
    // 할 날짜를 안 보내면 기존 날짜 유지 (null로 덮어쓰지 않음)
    LocalDate dueDate = request.dueDate() != null ? request.dueDate() : prepList.getDueDate();
    prepList.update(request.title(), dueDate, priority, assignedTo);
    return PrepListResponse.from(prepList);
  }

  // 완료/미완료 토글 - 완료 시 완료자(로그인 사용자)를 기록
  @Transactional
  public PrepListResponse togglePrepList(Long storeId, Long prepListId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PrepList prepList = findPrepListInStore(prepListId, store);
    prepList.toggleCompleted(user);
    return PrepListResponse.from(prepList);
  }

  // 수동 삭제 전용. 완료는 삭제하지 않고 보관하므로(toggle), 이 API는 항목 자체를 없앨 때만 사용
  @Transactional
  public void deletePrepList(Long storeId, Long prepListId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PrepList prepList = findPrepListInStore(prepListId, store);
    prepListRepository.delete(prepList);
  }

  private PrepList findPrepListInStore(Long prepListId, Store store) {
    return prepListRepository.findByIdAndStore(prepListId, store)
        .orElseThrow(() -> new CustomException(ErrorCode.PREP_LIST_NOT_FOUND));
  }

  private Employee resolveEmployee(Long employeeId, Store store) {
    if (employeeId == null)
      return null;
    return employeeService.findEmployeeInStore(employeeId, store);
  }
}
