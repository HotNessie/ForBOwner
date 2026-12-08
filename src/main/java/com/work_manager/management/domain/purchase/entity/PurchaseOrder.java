package com.work_manager.management.domain.purchase.entity;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

// 발주 이력. 예측의 원천 시계열 데이터 (품목별 발주 주기·양·리드타임 분석용)
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class PurchaseOrder extends BaseEntity {

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "store_id", nullable = false)
  private Store store;

  // 발주 품목 (재고 참조 필수). 한 품목은 여러 번 발주되므로 N:1
  // (같은 품목의 발주 이력이 시계열로 쌓여야 소모 주기·양을 예측할 수 있다)
  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "inventory_item_id", nullable = false)
  private InventoryItem inventoryItem;

  @Column(nullable = false)
  private Double quantity; // 발주량 (재고 품목의 unit 기준)

  @Column(nullable = false)
  private LocalDate orderedDate; // 발주일 (소모 주기 계산의 축)

  private LocalDate receivedDate; // 입고일 (null이면 아직 미입고)

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  @Builder.Default
  private PurchaseStatus status = PurchaseStatus.ORDERED;

  private String memo;

  public void update(Double quantity, LocalDate orderedDate, String memo) {
    this.quantity = quantity;
    this.orderedDate = orderedDate;
    this.memo = memo;
  }

  // 입고 처리 - 입고일을 기록하고 RECEIVED로 전환
  public void markReceived(LocalDate receivedDate) {
    this.receivedDate = receivedDate;
    this.status = PurchaseStatus.RECEIVED;
  }

  // 입고 취소 (되돌리기)
  public void markOrdered() {
    this.receivedDate = null;
    this.status = PurchaseStatus.ORDERED;
  }

  // 리드타임(발주~입고 일수). 입고 전이면 null
  public Long getLeadTimeDays() {
    if (receivedDate == null)
      return null;
    return java.time.temporal.ChronoUnit.DAYS.between(orderedDate, receivedDate);
  }
}
