package com.work_manager.management.domain.shift.entity;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.part.entity.Part;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import com.work_manager.management.global.util.KoreaTime;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

// 하루 한 사람의 근무 한 건 = 예정 + 실제 기록
//  - 예정(plannedStart~plannedEnd)은 만들 때 파트 시간을 복사해 저장한다
//    → 나중에 파트 시간을 바꿔도 이미 만든 근무는 바뀌지 않는다
//  - 실제(clockIn~clockOut)는 출퇴근 버튼, 직접 입력, 자정 자동 확정으로 채운다
//  - 하루에 근무가 두 번이면 행도 두 개 (예: 오전, 오후)
//  - 대타·교대는 employee를 바꾼다
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
@Table(indexes = {
    @Index(name = "idx_shift_store_date", columnList = "store_id, work_date"),
    @Index(name = "idx_shift_employee_date", columnList = "employee_id, work_date")
})
public class Shift extends BaseEntity {

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "store_id", nullable = false)
  private Store store;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "employee_id", nullable = false)
  private Employee employee;

  // 근무일. 자정을 넘기는 근무(22:00~02:00)는 시작한 날
  @Column(name = "work_date", nullable = false)
  private LocalDate workDate;

  // 입력 편의·근무자 분류용 파트. 시간은 아래 예정 시각에 복사돼 있으므로 파트를 지우면 비우기만 한다
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "part_id")
  @OnDelete(action = OnDeleteAction.SET_NULL)
  private Part part;

  // 예정 시각. 예정 없이 출근한 추가 근무는 null
  private LocalDateTime plannedStart;
  private LocalDateTime plannedEnd;

  // 이 근무에 적용하는 시급. 만들 때 근무자 시급을 복사해 둔다 (예정 시각을 파트에서 복사하는 것과 같은 이유)
  // → 근무자 시급을 바꿔도 지난 근무의 급여는 그대로. 바꿀 때 정한 적용 시작일 이후 근무만 새 시급으로 바뀐다
  // 시급 미입력 근무자면 null (급여 0으로 계산)
  private Integer hourlyWage;

  // 실제 시각. 출근 전이면 둘 다 null, 근무 중이면 clockOut만 null
  private LocalDateTime clockIn;
  private LocalDateTime clockOut;

  @Builder.Default
  private int breakMinutes = 0; // 휴게 시간 (분)

  // 실제 시각을 기록한 방식. 실제 기록이 없으면 null
  @Enumerated(EnumType.STRING)
  private ShiftSource source;

  // 사람이 실제 시각을 직접 입력·수정한 시각 (MANUAL일 때). 시스템 변경과 구분하려고 updatedAt과 따로 둔다
  private LocalDateTime editedAt;

  private String memo;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  @Builder.Default
  private ShiftType type = ShiftType.REGULAR;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  @Builder.Default
  private ShiftStatus status = ShiftStatus.PLANNED;

  // ---- 상태 ----

  public boolean hasPlan() {
    return plannedStart != null && plannedEnd != null;
  }

  public boolean isOff() {
    return type == ShiftType.OFF;
  }

  // 출근했고 아직 퇴근 안 함 (지난 날짜면 퇴근 누락)
  public boolean isWorking() {
    return clockIn != null && clockOut == null;
  }

  // 지금 시각이 예정 시간 안인지
  public boolean coversPlanned(LocalDateTime at) {
    return hasPlan() && !at.isBefore(plannedStart) && !at.isAfter(plannedEnd);
  }

  // ---- 변경 ----

  // 예정 정보 수정 (실제 기록과 출처는 건드리지 않음)
  public void updatePlan(LocalDate workDate, Part part, LocalDateTime plannedStart, LocalDateTime plannedEnd,
      String memo) {
    this.workDate = workDate;
    this.part = part;
    this.plannedStart = plannedStart;
    this.plannedEnd = plannedEnd;
    this.memo = memo;
  }

  public void changeType(ShiftType type) {
    this.type = type;
  }

  // 대타·교대: 근무자 교체. 일하는 사람이 바뀌므로 시급도 그 사람의 시급으로
  public void changeEmployee(Employee employee) {
    this.employee = employee;
    this.hourlyWage = employee.getHourlyWage();
  }

  // 시급 변경 (근무자 시급을 바꾸면서 적용 시작일 이후 근무에 반영할 때)
  public void changeWage(Integer hourlyWage) {
    this.hourlyWage = hourlyWage;
  }

  // 피드 등에 쓰는 근무 이름: "오전 09:00~14:00" (파트 없으면 시간만, 예정도 없으면 빈 문자열)
  public String getLabel() {
    DateTimeFormatter hm = DateTimeFormatter.ofPattern("HH:mm");
    String time = hasPlan() ? plannedStart.format(hm) + "~" + plannedEnd.format(hm) : "";
    // return part != null ? (part.getName() + " " + time).trim() : time;
    return part != null ? (part.getName() + " ").trim() : time;
  }

  // 사람이 실제 시각을 직접 입력·수정 → MANUAL + 수정 시각. 출근을 비우면 실제 기록을 지운다
  public void recordManually(LocalDateTime clockIn, LocalDateTime clockOut, int breakMinutes) {
    this.clockIn = clockIn;
    this.clockOut = clockIn != null ? clockOut : null;
    this.breakMinutes = breakMinutes;
    this.source = clockIn != null ? ShiftSource.MANUAL : null;
    this.editedAt = clockIn != null ? KoreaTime.now() : null;
    refreshStatus();
  }

  // 출근 버튼
  public void clockIn(LocalDateTime at) {
    this.clockIn = at;
    this.clockOut = null;
    this.source = ShiftSource.CLOCK;
    refreshStatus();
  }

  // 퇴근 버튼 (출처는 그대로 둠)
  public void clockOut(LocalDateTime at) {
    this.clockOut = at;
    refreshStatus();
  }

  // 자정 자동 확정: 기록 없이 지난 예정 근무를 예정 시각 그대로 완료 처리
  public void confirmAsPlanned() {
    this.clockIn = plannedStart;
    this.clockOut = plannedEnd;
    this.source = ShiftSource.AUTO;
    refreshStatus();
  }

  private void refreshStatus() {
    this.status = clockIn != null && clockOut != null ? ShiftStatus.DONE : ShiftStatus.PLANNED;
  }

  // ---- 계산 ----

  // 예정 근무 시간(분)
  public long getPlannedMinutes() {
    return hasPlan() ? Math.max(0, Duration.between(plannedStart, plannedEnd).toMinutes()) : 0;
  }

  // 실제 근무 시간(분). 근무 완료 전이면 0 (진행 중인 근무는 급여에 넣지 않음)
  public long getWorkedMinutes() {
    if (status != ShiftStatus.DONE) {
      return 0;
    }
    return Math.max(0, Duration.between(clockIn, clockOut).toMinutes() - breakMinutes);
  }

  // 예상 급여에 쓰는 시간(분): 예정 시간. 예정 없이 일한 추가 근무는 실제 근무 시간. 휴무는 0
  public long getExpectedMinutes() {
    if (isOff()) {
      return 0;
    }
    return hasPlan() ? getPlannedMinutes() : getWorkedMinutes();
  }

  // 예상 급여 = 예상 시간 x 이 근무의 시급
  public long getExpectedWage() {
    return wageOf(getExpectedMinutes());
  }

  // 확정 급여 = 실제 근무 시간 x 이 근무의 시급 (근무 완료 전이면 0)
  public long getActualWage() {
    return isOff() ? 0 : wageOf(getWorkedMinutes());
  }

  // 분 단위 급여. 1원 미만은 버린다 (정수 나눗셈)
  private long wageOf(long minutes) {
    return hourlyWage == null ? 0 : minutes * hourlyWage / 60;
  }
}
