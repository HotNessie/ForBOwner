package com.work_manager.management.domain.purchase.entity;

public enum PurchaseStatus {
  ORDERED, // 발주함
  RECEIVED // 입고됨 (입고일 기록 → 리드타임 계산)
}