package com.work_manager.management.domain.payroll.service;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.payroll.dto.PayrollResponse;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.shift.entity.ShiftStatus;
import com.work_manager.management.domain.shift.repository.ShiftRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// 급여 집계 (근무일 기준, 휴무 제외). 시급은 근무 행마다 저장된 값(Shift.hourlyWage)을 쓴다
//  - 예상: 예정 시간 x 시급. 예정 없이 일한 추가 근무는 실제 근무 시간으로 계산
//  - 확정: 근무 완료(DONE)된 근무의 실제 근무 시간(휴게 제외) x 시급
//  - 근무 한 건마다 1원 미만은 버리고 합산
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PayrollService {

  private final StoreService storeService;
  private final EmployeeRepository employeeRepository;
  private final ShiftRepository shiftRepository;

  // 근무자별 급여 누적용 (예상/확정 각각)
  private static class Acc {
    long scheduledMinutes;
    long expectedWage;
    long workedMinutes;
    long actualWage;
    int workLogCount;

    void add(Shift s) {
      if (s.isOff()) {
        return;
      }
      scheduledMinutes += s.getExpectedMinutes();
      expectedWage += s.getExpectedWage();

      if (s.getStatus() == ShiftStatus.DONE) {
        workedMinutes += s.getWorkedMinutes();
        actualWage += s.getActualWage();
        workLogCount += 1;
      }
    }
  }

  public PayrollResponse getPayroll(Long storeId, LocalDate from, LocalDate to, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);

    // 이름·현재 시급 표시를 위해 매장 근무자(퇴직자 포함) 맵 준비
    Map<Long, Employee> empMap = new LinkedHashMap<>();
    for (Employee e : employeeRepository.findAllByStore(store)) {
      empMap.put(e.getId(), e);
    }

    Map<Long, Acc> agg = new LinkedHashMap<>();
    for (Shift s : shiftRepository.findAllByStoreAndWorkDateBetween(store, from, to)) {
      Employee e = s.getEmployee();
      agg.computeIfAbsent(e.getId(), k -> new Acc()).add(s);
    }

    List<PayrollResponse.EmployeePayroll> employees = agg.entrySet().stream()
        .map(entry -> {
          Employee e = empMap.get(entry.getKey());
          Acc a = entry.getValue();
          return new PayrollResponse.EmployeePayroll(
              e.getId(), e.getName(), e.getHourlyWage(),
              a.scheduledMinutes, a.expectedWage,
              a.workedMinutes, a.actualWage, a.workLogCount);
        })
        .sorted(Comparator.comparing(PayrollResponse.EmployeePayroll::employeeName))
        .toList();

    long totalExpected = employees.stream().mapToLong(PayrollResponse.EmployeePayroll::expectedWage).sum();
    long totalActual = employees.stream().mapToLong(PayrollResponse.EmployeePayroll::actualWage).sum();

    return new PayrollResponse(from, to, totalExpected, totalActual, employees);
  }

  // 근무자 본인의 급여 (해당 매장). 프론트 계산 대신 서버에서 동일 규칙으로 산출
  public PayrollResponse.EmployeePayroll getMyPayroll(Long storeId, LocalDate from, LocalDate to, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Employee me = employeeRepository.findMemberProfile(store, user)
        .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));

    return payrollOf(me, from, to);
  }

  // 내 프로필 하나의 급여 (현재 매장·퇴사한 매장 모두). 기록 주인(linkedUser)이 본인이어야 한다
  public PayrollResponse.EmployeePayroll getMyProfilePayroll(Long employeeId, LocalDate from, LocalDate to, User user) {
    Employee me = employeeRepository.findById(employeeId)
        .filter(e -> e.getLinkedUser() != null && e.getLinkedUser().getId().equals(user.getId()))
        .orElseThrow(() -> new CustomException(ErrorCode.EMPLOYEE_NOT_FOUND));
    return payrollOf(me, from, to);
  }

  private PayrollResponse.EmployeePayroll payrollOf(Employee me, LocalDate from, LocalDate to) {
    Acc acc = new Acc();
    for (Shift s : shiftRepository.findAllByStoreAndEmployeeAndWorkDateBetween(me.getStore(), me, from, to)) {
      acc.add(s);
    }
    return new PayrollResponse.EmployeePayroll(
        me.getId(), me.getName(), me.getHourlyWage(),
        acc.scheduledMinutes, acc.expectedWage, acc.workedMinutes, acc.actualWage, acc.workLogCount);
  }
}
