package com.work_manager.management.global.init;

import com.work_manager.management.domain.employee.dto.EmployeeRequest;
import com.work_manager.management.domain.employee.dto.EmployeeResponse;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.employee.service.EmployeeLinkService;
import com.work_manager.management.domain.employee.service.EmployeeService;
import com.work_manager.management.domain.part.dto.PartRequest;
import com.work_manager.management.domain.part.dto.PartResponse;
import com.work_manager.management.domain.part.service.PartService;
import com.work_manager.management.domain.shift.dto.ShiftBulkRequest;
import com.work_manager.management.domain.shift.service.ShiftService;
import com.work_manager.management.domain.store.dto.StoreRequest;
import com.work_manager.management.domain.store.dto.StoreResponse;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.dto.RegisterRequest;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.entity.UserRole;
import com.work_manager.management.domain.user.repository.UserRepository;
import com.work_manager.management.domain.user.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import com.work_manager.management.global.util.KoreaTime;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

// 로컬 개발 전용 테스트 데이터 시더.
// local 프로필은 create-drop이라 재시작마다 DB가 비므로, 데모 사장·매장·파트·직원·근무를 심어 둔다.
// 로그인: demo@demo.com / password123
@Slf4j
@Component
@Profile("local")
@RequiredArgsConstructor
public class DevDataSeeder implements CommandLineRunner {

  private final UserService userService;
  private final UserRepository userRepository;
  private final StoreService storeService;
  private final PartService partService;
  private final EmployeeService employeeService;
  private final EmployeeRepository employeeRepository;
  private final EmployeeLinkService employeeLinkService;
  private final ShiftService shiftService;

  @Override
  public void run(String... args) {
    if (userRepository.count() > 0) {
      return; // 이미 데이터가 있으면 건너뜀 (devtools 재시작 등)
    }

    // 1) 데모 사장 + 매장 (매장 생성 시 사장 Employee 자동 생성됨)
    userService.register(new RegisterRequest(
        "demo@demo.com", "password123", "데모사장", "010-0000-0000", UserRole.OWNER));
    User owner = userRepository.findByEmail("demo@demo.com").orElseThrow();

    StoreResponse store = storeService.createStore(
        new StoreRequest("데모카페", "서울시 어딘가", "02-000-0000", 10030), owner);
    Long storeId = store.id();

    // 2) 파트(시간대만): 오전 09:00~14:00, 오후 14:00~22:00
    PartResponse morning = partService.createPart(storeId,
        new PartRequest("오전", LocalTime.of(9, 0), LocalTime.of(14, 0), 0), owner);
    PartResponse afternoon = partService.createPart(storeId,
        new PartRequest("오후", LocalTime.of(14, 0), LocalTime.of(22, 0), 1), owner);

    // 3) 직원 4명 (알바). 데모는 한 달 전 입사로 설정해 과거 이력도 표시
    LocalDate hiredOn = KoreaTime.today().minusMonths(1);
    EmployeeResponse kim = employeeService.createEmployee(storeId,
        new EmployeeRequest("김알바", "010-1111-1111", 10030, "홀", hiredOn, null), owner);

    EmployeeResponse lee = employeeService.createEmployee(storeId,
        new EmployeeRequest("이알바", "010-2222-2222", 10030, "홀", hiredOn, null), owner);
    EmployeeResponse park = employeeService.createEmployee(storeId,
        new EmployeeRequest("박알바", "010-3333-3333", 11000, "주방", hiredOn, null), owner);
    EmployeeResponse choi = employeeService.createEmployee(storeId,
        new EmployeeRequest("최알바", "010-4444-4444", 11000, "주방", hiredOn, null), owner);

    // 테스트용 알바생 계정: 매장에 연동 요청 → 사장이 미리 만든 김알바 프로필에 연결해 승인
    // 로그인: kim@demo.com / password123
    userService.register(new RegisterRequest(
        "kim@demo.com", "password123", "김알바", "010-1111-1111", UserRole.EMPLOYEE));
    User kimUser = userRepository.findByEmail("kim@demo.com").orElseThrow();
    Long kimRequestId = employeeLinkService.requestJoin(storeId, kimUser).id();
    employeeLinkService.approve(storeId, kimRequestId, kim.id(), owner);

    // 자동 생성된 사장 본인 Employee (linkedUser=사장). 로그인 사장의 "본인 근무"로 잡히는 프로필
    Employee ownerEmp = employeeRepository.findAllMemberProfiles(owner).get(0);

    // 4) 근무: 입사일 ~ 다음 달까지 매일 오전 = 사장·김·이, 오후 = 박·최
    //    지난 근무는 서버 기동 직후 자동 확정 작업이 예정대로 근무 완료 처리한다
    //    (일괄 생성은 한 번에 62일까지라 30일씩 나눠 만든다)
    LocalDate last = KoreaTime.today().plusMonths(1);
    for (LocalDate from = hiredOn; !from.isAfter(last); from = from.plusDays(30)) {
      List<LocalDate> dates = from.datesUntil(min(from.plusDays(30), last.plusDays(1))).toList();
      shiftService.createBulk(storeId, new ShiftBulkRequest(dates,
          List.of(ownerEmp.getId(), kim.id(), lee.id()), morning.id(), morning.startTime(), morning.endTime(), null), owner);
      shiftService.createBulk(storeId, new ShiftBulkRequest(dates,
          List.of(park.id(), choi.id()), afternoon.id(), afternoon.startTime(), afternoon.endTime(), null), owner);
    }

    log.info("[DevDataSeeder] 데모 데이터 생성 완료 - 사장 demo@demo.com, 알바 kim@demo.com (둘 다 password123), 매장 '{}'",
        store.name());
  }

  private static LocalDate min(LocalDate a, LocalDate b) {
    return a.isBefore(b) ? a : b;
  }
}
