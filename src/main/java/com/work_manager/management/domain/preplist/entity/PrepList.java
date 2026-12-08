package com.work_manager.management.domain.preplist.entity;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class PrepList extends BaseEntity {

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "store_id", nullable = false)
  private Store store;

  // 특정 알바생에게 할당 가능 (null이면 매장 공통 PrepList)
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "assigned_to")
  private Employee assignedTo;

  @Column(nullable = false)
  private String title;

  @Builder.Default
  private boolean completed = false;

  // 완료 시각 - 완료 보관 정책(삭제하지 않고 남김). 재고 차감/발주 예측의 소모 이력 근거
  private LocalDateTime completedAt;

  // 완료를 처리한 사람 (사장 또는 근무자 계정)
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "completed_by")
  private User completedBy;

  private LocalDate dueDate;

  @Enumerated(EnumType.STRING)
  @Builder.Default
  private PrepListPriority priority = PrepListPriority.MEDIUM;

  public void update(String title, LocalDate dueDate, PrepListPriority priority, Employee assignedTo) {
    this.title = title;
    this.dueDate = dueDate;
    this.priority = priority;
    this.assignedTo = assignedTo;
  }

  // 완료/미완료 토글. 완료 시 완료자·완료시각을 기록하고, 되돌리면 비운다
  public void toggleCompleted(User actor) {
    this.completed = !this.completed;
    if (this.completed) {
      this.completedAt = LocalDateTime.now();
      this.completedBy = actor;
    } else {
      this.completedAt = null;
      this.completedBy = null;
    }
  }
}