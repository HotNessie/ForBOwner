package com.work_manager.management.domain.purchase.dto;

import java.time.LocalDate;

// 품목별 발주 예측 (발주 이력의 리듬 분석 결과)
// 발주일 간격에 사장의 리드타임 감안 발주가 이미 반영되므로, 다음 예상일이 곧 권장 발주일
public record ForecastResponse(
        Long inventoryItemId,
        String itemName,
        String unit,
        int orderCount,             // 분석에 쓰인 발주 횟수
        int avgIntervalDays,        // 평균 발주 간격(일)
        LocalDate lastOrderedDate,  // 마지막 발주일
        LocalDate nextExpectedDate, // 다음 발주 예상일 = 권장 발주일 (마지막 + 평균간격)
        double avgQuantity          // 평균 발주량
) {}
