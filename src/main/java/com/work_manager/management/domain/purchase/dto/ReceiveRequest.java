package com.work_manager.management.domain.purchase.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

// 입고 처리 요청
public record ReceiveRequest(
        @NotNull(message = "입고일은 필수입니다.")
        LocalDate receivedDate
) {}
