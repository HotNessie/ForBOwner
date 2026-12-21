package com.work_manager.management.domain.shift.service;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.employee.service.EmployeeService;
import com.work_manager.management.domain.part.entity.Part;
import com.work_manager.management.domain.part.service.PartService;
import com.work_manager.management.domain.shift.dto.ShiftBulkRequest;
import com.work_manager.management.domain.shift.dto.ShiftBulkResponse;
import com.work_manager.management.domain.shift.dto.ShiftRequest;
import com.work_manager.management.domain.shift.dto.ShiftResponse;
import com.work_manager.management.domain.shift.dto.TodayShiftResponse;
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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

// 근무(예정 + 실제) 관리
// 권한: 사장은 매장 전체, 근무자는 본인 근무만 (동료 근무는 예정만 보이고 실제 기록·급여는 가림)
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShiftService {

  private final ShiftRepository shiftRepository;
  private final StoreService storeService;
  private final EmployeeService employeeService;
  private final EmployeeRepository employeeRepository;
  private final PartService partService;
  private final ShiftFeed shiftFeed;

  // 로그인 유저의 이 매장 권한. me = 이 매장의 내 근무자 프로필 (사장도 본인 프로필이 있음)
  private record Access(Store store, boolean owner, Employee me) {
    boolean isMine(Shift s) {
      return me != null && s.getEmployee().getId().equals(me.getId());
    }

    boolean canSeeActual(Shift s) {
      return owner || isMine(s);
    }
  }

  // ---- 조회 ----

  // 매장 달력 (사장·LINKED 근무자)
  public List<ShiftResponse> getShifts(Long storeId, LocalDate from, LocalDate to, User user) {
    Access a = access(storeId, user);
    return sorted(shiftRepository.findAllByStoreAndWorkDateBetween(a.store(), from, to)).stream()
        .map(s -> ShiftResponse.of(s, a.canSeeActual(s)))
        .toList();
  }

  // 개인 통합 달력 - 연동된 모든 매장의 내 근무
  public List<ShiftResponse> getMyShifts(LocalDate from, LocalDate to, User user) {
    return sorted(shiftRepository.findMine(user, from, to)).stream()
        .map(s -> ShiftResponse.of(s, true))
        .toList();
  }

  // 헤더 출퇴근 버튼용: 오늘 내 근무 + 아직 퇴근 안 한 근무 (모든 매장)
  public TodayShiftResponse getMyToday(User user) {
    LocalDate today = KoreaTime.today();
    List<ShiftResponse> shifts = sorted(shiftRepository.findMyTodayOrOpen(user, today)).stream()
        .map(s -> ShiftResponse.of(s, true))
        .toList();
    return new TodayShiftResponse(today, shifts);
  }

  // ---- 생성 ----

  // 여러 날짜 x 여러 근무자 예정 근무 일괄 생성
  //  - 근무자는 본인만, 사장은 아무나
  //  - 같은 근무자·날짜·시작 시각의 근무가 이미 있거나 재직 기간 밖이면 건너뜀
  @Transactional
  public ShiftBulkResponse createBulk(Long storeId, ShiftBulkRequest request, User user) {
    Access a = access(storeId, user);
    List<Employee> targets = a.owner() && request.employeeIds() != null && !request.employeeIds().isEmpty()
        ? request.employeeIds().stream().distinct()
            .map(id -> employeeService.findEmployeeInStore(id, a.store()))
            .toList()
        : List.of(requireMe(a));
    Part part = request.partId() != null ? partService.findPartInStore(request.partId(), a.store()) : null;
    if (request.startTime().equals(request.endTime())) {
      throw new CustomException(ErrorCode.INVALID_WORK_TIME);
    }
    ShiftType type = request.type() == ShiftType.EXTRA ? ShiftType.EXTRA : ShiftType.REGULAR;

    List<LocalDate> dates = request.dates().stream().distinct().sorted().toList();
    record Key(Long employeeId, LocalDateTime start) {
    }
    Set<Key> existing = new HashSet<>();
    for (Shift s : shiftRepository.findAllByStoreAndWorkDateBetween(a.store(), dates.get(0),
        dates.get(dates.size() - 1))) {
      if (s.getPlannedStart() != null) {
        existing.add(new Key(s.getEmployee().getId(), s.getPlannedStart()));
      }
    }

    List<Shift> created = new ArrayList<>();
    int skipped = 0;
    for (Employee emp : targets) {
      for (LocalDate date : dates) {
        LocalDateTime start = date.atTime(request.startTime());
        if (!isEmployedOn(emp, date) || !existing.add(new Key(emp.getId(), start))) {
          skipped++;
          continue;
        }
        created.add(Shift.builder()
            .store(a.store())
            .employee(emp)
            .hourlyWage(emp.getHourlyWage())
            .workDate(date)
            .part(part)
            .plannedStart(start)
            .plannedEnd(endOf(date, request.startTime(), request.endTime()))
            .type(type)
            .build());
      }
    }
    List<ShiftResponse> responses = sorted(shiftRepository.saveAll(created)).stream()
        .map(s -> ShiftResponse.of(s, true))
        .toList();
    return new ShiftBulkResponse(responses.size(), skipped, responses);
  }

  // 근무 한 건 등록 (예정만, 예정 + 실제, 또는 예정 없이 실제만 = 추가 근무)
  @Transactional
  public ShiftResponse create(Long storeId, ShiftRequest request, User user) {
    Access a = access(storeId, user);
    Employee employee = a.owner() && request.employeeId() != null
        ? employeeService.findEmployeeInStore(request.employeeId(), a.store())
        : requireMe(a);
    Times t = resolve(request);
    ShiftType type = request.type() == ShiftType.EXTRA || !t.hasPlan() ? ShiftType.EXTRA : ShiftType.REGULAR;

    Shift shift = Shift.builder()
        .store(a.store())
        .employee(employee)
        .hourlyWage(employee.getHourlyWage())
        .workDate(request.workDate())
        .part(findPart(request.partId(), a.store()))
        .plannedStart(t.plannedStart())
        .plannedEnd(t.plannedEnd())
        .memo(request.memo())
        .type(type)
        .build();
    if (t.clockIn() != null) {
      shift.recordManually(t.clockIn(), t.clockOut(), request.breakMinutes());
    }
    return ShiftResponse.of(shiftRepository.save(shift), true);
  }

  // ---- 수정·삭제 ----

  // 근무 수정 (예정 + 실제). 실제 시각이 바뀌었을 때만 MANUAL + 수정 시각
  //  - 사장이 근무자를 바꾸면 대타 처리
  //  - 휴무 처리·취소는 사장만 (changeType)
  @Transactional
  public ShiftResponse update(Long storeId, Long shiftId, ShiftRequest request, User user) {
    Access a = access(storeId, user);
    Shift shift = findAllowed(a, shiftId);
    Times t = resolve(request);

    Employee before = shift.getEmployee();
    boolean wasOff = shift.isOff();
    if (a.owner() && request.employeeId() != null && !request.employeeId().equals(before.getId())) {
      shift.changeEmployee(employeeService.findEmployeeInStore(request.employeeId(), a.store()));
    }
    shift.updatePlan(request.workDate(), findPart(request.partId(), a.store()), t.plannedStart(), t.plannedEnd(),
        request.memo());
    if (request.type() != null && (a.owner() || (!shift.isOff() && request.type() != ShiftType.OFF))) {
      shift.changeType(request.type());
    }
    // 피드: 대타(근무자 변경), 휴무 처리·취소만
    if (!shift.getEmployee().getId().equals(before.getId())) {
      shiftFeed.substitute(shift, before, user);
    }
    if (wasOff != shift.isOff()) {
      shiftFeed.off(shift, user, shift.isOff());
    }
    boolean actualChanged = !Objects.equals(t.clockIn(), shift.getClockIn())
        || !Objects.equals(t.clockOut(), shift.getClockOut())
        || request.breakMinutes() != shift.getBreakMinutes();
    if (actualChanged) {
      shift.recordManually(t.clockIn(), t.clockOut(), request.breakMinutes());
    }
    return ShiftResponse.of(shift, true);
  }

  // 휴무 처리 / 휴무 취소 (사장)
  @Transactional
  public ShiftResponse changeType(Long storeId, Long shiftId, ShiftType type, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    Shift shift = findInStore(shiftId, store);
    boolean wasOff = shift.isOff();
    shift.changeType(type);
    if (wasOff != shift.isOff()) {
      shiftFeed.off(shift, owner, shift.isOff());
    }
    return ShiftResponse.of(shift, true);
  }

  @Transactional
  public void delete(Long storeId, Long shiftId, User user) {
    Access a = access(storeId, user);
    Shift shift = findAllowed(a, shiftId);
    shiftFeed.deleted(shift, user); // 피드: 근무 삭제 (지운 사람 포함)
    shiftRepository.delete(shift);
  }

  // ---- 다른 도메인에서 쓰는 조회 (대타 요청) ----

  public Shift findInStore(Long shiftId, Store store) {
    return shiftRepository.findByIdAndStore(shiftId, store)
        .orElseThrow(() -> new CustomException(ErrorCode.SHIFT_NOT_FOUND));
  }

  // ---- 내부 ----

  private Access access(Long storeId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    boolean owner = store.getOwner().getId().equals(user.getId());
    Employee me = employeeRepository.findMemberProfile(store, user).orElse(null);
    return new Access(store, owner, me);
  }

  private Employee requireMe(Access a) {
    if (a.me() == null) {
      throw new CustomException(ErrorCode.NOT_STORE_MEMBER);
    }
    return a.me();
  }

  // 사장은 매장 전체, 근무자는 본인 근무만 (남의 것이면 없는 것처럼 404)
  private Shift findAllowed(Access a, Long shiftId) {
    Shift shift = findInStore(shiftId, a.store());
    if (!a.owner() && !a.isMine(shift)) {
      throw new CustomException(ErrorCode.SHIFT_NOT_FOUND);
    }
    return shift;
  }

  private Part findPart(Long partId, Store store) {
    return partId != null ? partService.findPartInStore(partId, store) : null;
  }

  private static boolean isEmployedOn(Employee e, LocalDate date) {
    if (e.getHiredOn() != null && date.isBefore(e.getHiredOn())) {
      return false;
    }
    return e.getResignedOn() == null || !date.isAfter(e.getResignedOn());
  }

  // 요청의 "HH:mm" 시각들을 근무일 기준 일시로 바꾼 값
  private record Times(LocalDateTime plannedStart, LocalDateTime plannedEnd, LocalDateTime clockIn,
      LocalDateTime clockOut) {
    boolean hasPlan() {
      return plannedStart != null;
    }
  }

  private Times resolve(ShiftRequest r) {
    LocalDate d = r.workDate();
    // 예정은 시작·종료를 함께, 퇴근은 출근이 있을 때만
    if ((r.plannedStart() == null) != (r.plannedEnd() == null) || (r.clockIn() == null && r.clockOut() != null)) {
      throw new CustomException(ErrorCode.INVALID_SHIFT);
    }
    if (r.plannedStart() == null && r.clockIn() == null) {
      throw new CustomException(ErrorCode.INVALID_SHIFT);
    }
    LocalDateTime ps = r.plannedStart() != null ? d.atTime(r.plannedStart()) : null;
    LocalDateTime pe = r.plannedStart() != null ? endOf(d, r.plannedStart(), r.plannedEnd()) : null;
    LocalDateTime ci = r.clockIn() != null ? d.atTime(r.clockIn()) : null;
    LocalDateTime co = r.clockOut() != null ? endOf(d, r.clockIn(), r.clockOut()) : null;
    return new Times(ps, pe, ci, co);
  }

  // 종료가 시작보다 이르면 다음 날 (자정을 넘긴 근무). 같으면 잘못된 입력
  private static LocalDateTime endOf(LocalDate date, LocalTime start, LocalTime end) {
    if (end.equals(start)) {
      throw new CustomException(ErrorCode.INVALID_WORK_TIME);
    }
    return end.isAfter(start) ? date.atTime(end) : date.plusDays(1).atTime(end);
  }

  // 날짜 → 시작(예정, 없으면 출근) → 근무자 이름 순
  static List<Shift> sorted(List<Shift> shifts) {
    return shifts.stream()
        .sorted(Comparator.comparing(Shift::getWorkDate)
            .thenComparing(ShiftService::startOf, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(s -> s.getEmployee().getName()))
        .toList();
  }

  private static LocalDateTime startOf(Shift s) {
    return s.getPlannedStart() != null ? s.getPlannedStart() : s.getClockIn();
  }
}
