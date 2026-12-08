package com.work_manager.management.domain.shift.service;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.shift.dto.ShiftResponse;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.shift.entity.ShiftType;
import com.work_manager.management.domain.shift.repository.ShiftRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import com.work_manager.management.global.util.KoreaTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

// 출근·퇴근 버튼 (로그인 유저 본인 프로필, 서버 한국 시각 분 단위)
@Service
@RequiredArgsConstructor
@Transactional
public class ShiftClockService {

  private final StoreService storeService;
  private final EmployeeRepository employeeRepository;
  private final ShiftRepository shiftRepository;
  private final ShiftFeed shiftFeed;

  // 출근
  //  1) 이미 근무 중(퇴근 안 한 근무가 있음)이면 거절
  //  2) 지금이 이미 기록된 예정 근무 시간 안이면 거절 → 프론트가 "수정하시겠습니까?"로 안내
  //  3) 아직 기록 없고 끝나지 않은 예정 근무 중 시작이 가장 가까운 것에 출근 기록
  //  4) 그런 예정이 없으면 예정 없는 추가 근무를 새로 만든다
  public ShiftResponse clockIn(Long storeId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Employee me = myProfile(store, user);
    if (findOpen(store, me).isPresent()) {
      throw new CustomException(ErrorCode.ALREADY_WORKING);
    }
    LocalDateTime now = KoreaTime.now().truncatedTo(ChronoUnit.MINUTES);
    LocalDate today = now.toLocalDate();

    // 어제 시작해 자정을 넘기는 근무도 고려
    List<Shift> mine = shiftRepository.findAllByStoreAndEmployeeAndWorkDateBetween(store, me, today.minusDays(1), today)
        .stream().filter(s -> !s.isOff()).toList();

    if (mine.stream().anyMatch(s -> s.getClockIn() != null && s.coversPlanned(now))) {
      throw new CustomException(ErrorCode.ALREADY_RECORDED);
    }

    Shift shift = mine.stream()
        .filter(s -> s.hasPlan() && s.getClockIn() == null && s.getPlannedEnd().isAfter(now))
        .min(Comparator.comparingLong(s -> Math.abs(Duration.between(s.getPlannedStart(), now).toMinutes())))
        .orElseGet(() -> shiftRepository.save(Shift.builder()
            .store(store)
            .employee(me)
            .hourlyWage(me.getHourlyWage())
            .workDate(today)
            .type(ShiftType.EXTRA)
            .build()));
    shift.clockIn(now);
    shiftFeed.clockIn(shift, user);
    return ShiftResponse.of(shift, true);
  }

  // 퇴근: 근무 중인 근무에 지금 시각을 퇴근으로 기록 → 근무 완료
  public ShiftResponse clockOut(Long storeId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Employee me = myProfile(store, user);
    Shift shift = findOpen(store, me).orElseThrow(() -> new CustomException(ErrorCode.NOT_WORKING));
    LocalDateTime now = KoreaTime.now().truncatedTo(ChronoUnit.MINUTES);
    // 출근 직후(같은 분) 퇴근을 눌러도 출근 시각보다 앞서지 않게
    shift.clockOut(now.isAfter(shift.getClockIn()) ? now : shift.getClockIn());
    shiftFeed.clockOut(shift, user);
    return ShiftResponse.of(shift, true);
  }

  private Optional<Shift> findOpen(Store store, Employee me) {
    return shiftRepository.findFirstByStoreAndEmployeeAndClockInIsNotNullAndClockOutIsNullOrderByClockInDesc(store, me);
  }

  private Employee myProfile(Store store, User user) {
    return employeeRepository.findByStoreAndLinkedUser(store, user)
        .orElseThrow(() -> new CustomException(ErrorCode.NOT_STORE_MEMBER));
  }
}
