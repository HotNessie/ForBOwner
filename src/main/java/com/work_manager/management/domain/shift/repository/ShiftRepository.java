package com.work_manager.management.domain.shift.repository;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// 목록 조회는 응답에 쓰는 연관(근무자·파트·매장)을 한 번에 가져온다 (N+1 방지)
public interface ShiftRepository extends JpaRepository<Shift, Long> {

  // 기간별 매장 전체 근무 (근무일 기준)
  @EntityGraph(attributePaths = { "employee", "part", "store" })
  List<Shift> findAllByStoreAndWorkDateBetween(Store store, LocalDate from, LocalDate to);

  // 특정 근무자의 기간별 근무
  @EntityGraph(attributePaths = { "employee", "part", "store" })
  List<Shift> findAllByStoreAndEmployeeAndWorkDateBetween(Store store, Employee employee, LocalDate from,
      LocalDate to);

  Optional<Shift> findByIdAndStore(Long id, Store store);

  // 출근했는데 퇴근 안 한 근무 - 출근·퇴근 버튼 판단용
  Optional<Shift> findFirstByStoreAndEmployeeAndClockInIsNotNullAndClockOutIsNullOrderByClockInDesc(
      Store store, Employee employee);

  // 로그인 유저가 연동(LINKED)된 모든 매장의 내 근무 (개인 통합 달력)
  @EntityGraph(attributePaths = { "employee", "part", "store" })
  @Query("""
      SELECT s FROM Shift s
      WHERE s.employee.linkedUser = :user
        AND s.employee.linkStatus = com.work_manager.management.domain.employee.entity.LinkStatus.LINKED
        AND s.workDate BETWEEN :from AND :to
      """)
  List<Shift> findMine(@Param("user") User user, @Param("from") LocalDate from, @Param("to") LocalDate to);

  // 로그인 유저의 (모든 매장) 오늘 근무 + 아직 퇴근 안 한 근무 (자정을 넘긴 근무, 퇴근 누락 포함)
  @EntityGraph(attributePaths = { "employee", "part", "store" })
  @Query("""
      SELECT s FROM Shift s
      WHERE s.employee.linkedUser = :user
        AND s.employee.linkStatus = com.work_manager.management.domain.employee.entity.LinkStatus.LINKED
        AND (s.workDate = :date OR (s.clockIn IS NOT NULL AND s.clockOut IS NULL))
      """)
  List<Shift> findMyTodayOrOpen(@Param("user") User user, @Param("date") LocalDate date);

  // 자동 확정 대상: 지난 날짜의 예정 근무 중 실제 기록이 하나도 없고 예정 종료가 지난 것
  // (출근만 하고 퇴근 안 한 근무는 제외 → 퇴근 누락으로 남겨 사람이 입력)
  @Query("""
      SELECT s FROM Shift s
      WHERE s.workDate < :today
        AND s.status = com.work_manager.management.domain.shift.entity.ShiftStatus.PLANNED
        AND s.type <> com.work_manager.management.domain.shift.entity.ShiftType.OFF
        AND s.clockIn IS NULL
        AND s.plannedStart IS NOT NULL
        AND s.plannedEnd <= :now
      """)
  List<Shift> findToConfirm(@Param("today") LocalDate today, @Param("now") LocalDateTime now);

  // 퇴직자의 퇴직일 이후 근무 중 실제 기록이 없는 것 정리
  @Modifying
  @Query("DELETE FROM Shift s WHERE s.employee = :employee AND s.workDate > :date AND s.clockIn IS NULL")
  int deleteUnrecordedAfter(@Param("employee") Employee employee, @Param("date") LocalDate date);

  // 시급 변경: 적용 시작일 이후 근무의 시급을 새 값으로 (그 이전 근무는 원래 시급 유지)
  @Modifying
  @Query("UPDATE Shift s SET s.hourlyWage = :wage WHERE s.employee = :employee AND s.workDate >= :from")
  int updateWageFrom(@Param("employee") Employee employee, @Param("from") LocalDate from,
      @Param("wage") Integer wage);
}
