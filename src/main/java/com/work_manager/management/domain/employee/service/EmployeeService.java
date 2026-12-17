package com.work_manager.management.domain.employee.service;

import com.work_manager.management.domain.employee.dto.EmployeeRequest;
import com.work_manager.management.domain.employee.dto.EmployeeResponse;
import com.work_manager.management.domain.employee.dto.MemberResponse;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.EmployeeStatus;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.shift.repository.ShiftRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import com.work_manager.management.global.util.KoreaTime;
import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.event.StoreActivityEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final StoreService storeService;
    private final ShiftRepository shiftRepository;
    private final ApplicationEventPublisher publisher;

    // 재직 중인 알바생만 조회 (ACTIVE)
    public List<EmployeeResponse> getActiveEmployees(Long storeId, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        return employeeRepository.findAllByStoreAndStatus(store, EmployeeStatus.ACTIVE).stream()
                .map(EmployeeResponse::from)
                .toList();
    }

    // 매장 멤버 목록 (사장 + LINKED 근무자 접근). 대타/교대 대상 선택용, 시급 등은 제외
    public List<MemberResponse> getMembers(Long storeId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        return employeeRepository.findAllByStoreAndStatus(store, EmployeeStatus.ACTIVE).stream()
                .map(MemberResponse::from)
                .toList();
    }

    // 전체 알바생 조회 (퇴직자 포함)
    public List<EmployeeResponse> getAllEmployees(Long storeId, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        return employeeRepository.findAllByStore(store).stream()
                .map(EmployeeResponse::from)
                .toList();
    }

    // 알바생 단건 조회
    public EmployeeResponse getEmployee(Long storeId, Long employeeId, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        return EmployeeResponse.from(findEmployeeInStore(employeeId, store));
    }

    // 알바생 등록
    @Transactional
    public EmployeeResponse createEmployee(Long storeId, EmployeeRequest request, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Employee employee = Employee.builder()
                .store(store)
                .name(request.name())
                .phone(request.phone())
                .hourlyWage(request.hourlyWage())
                .position(request.position())
                .hiredOn(request.hiredOn() != null ? request.hiredOn() : LocalDate.now())
                .build();
        return EmployeeResponse.from(employeeRepository.save(employee));
    }

    // 알바생 정보 수정
    // 시급이 바뀌면 적용 시작일(없으면 오늘) 이후 근무의 시급도 함께 바꾼다
    @Transactional
    public EmployeeResponse updateEmployee(Long storeId, Long employeeId, EmployeeRequest request, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Employee employee = findEmployeeInStore(employeeId, store);
        boolean wageChanged = !Objects.equals(employee.getHourlyWage(), request.hourlyWage());
        employee.update(request.name(), request.phone(), request.hourlyWage(), request.position(), request.hiredOn());
        if (wageChanged) {
            LocalDate from = request.wageEffectiveFrom() != null ? request.wageEffectiveFrom() : KoreaTime.today();
            shiftRepository.updateWageFrom(employee, from, request.hourlyWage());
        }
        return EmployeeResponse.from(employee);
    }

    // 알바생 비활성화 (퇴직 처리). 데이터 보존을 위해 실제 삭제하지 않음
    // 퇴직일 이후의 근무 중 실제 기록이 없는 예정 근무는 정리한다
    @Transactional
    public void deactivateEmployee(Long storeId, Long employeeId, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Employee employee = findEmployeeInStore(employeeId, store);
        // 사장 본인 프로필은 퇴사 불가 (본인 근무·출퇴근을 잃음)
        if (employee.getLinkedUser() != null && employee.getLinkedUser().getId().equals(owner.getId())) {
            throw new CustomException(ErrorCode.CANNOT_RESIGN_OWNER);
        }
        resign(employee, owner);
    }

    // 근무자 본인의 즉시 퇴사 (근무지 관리 화면). 사장의 퇴직 처리와 같은 결과
    @Transactional
    public void resignBySelf(Long employeeId, User user) {
        Employee me = employeeRepository.findById(employeeId)
                .filter(e -> e.getLinkStatus() == LinkStatus.LINKED
                        && e.getLinkedUser() != null && e.getLinkedUser().getId().equals(user.getId()))
                .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));
        if (me.getStore().getOwner().getId().equals(user.getId())) {
            throw new CustomException(ErrorCode.CANNOT_RESIGN_OWNER);
        }
        resign(me, user);
    }

    // 퇴사 공통: 퇴사 상태 + 매장 접근 해제 → 퇴사일 이후 기록 없는 예정 근무 정리 → 피드
    private void resign(Employee employee, User actor) {
        employee.deactivate();
        shiftRepository.deleteUnrecordedAfter(employee, employee.getResignedOn());
        publisher.publishEvent(new StoreActivityEvent(employee.getStore(), actor, SystemEventType.MEMBER_LEFT,
                employee.getName() + "님이 퇴사했어요"));
    }

    // 해당 매장 소속 알바생인지 검증 (근무, 교대 서비스에서 재사용)
    public Employee findEmployeeInStore(Long employeeId, Store store) {
        return employeeRepository.findByIdAndStore(employeeId, store)
                .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));
    }
}
