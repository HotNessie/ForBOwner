package com.work_manager.management.domain.shift.dto;

import java.time.LocalDate;
import java.util.List;

// 헤더 출퇴근 버튼용: 오늘(한국 시간) 내 근무 + 아직 퇴근 안 한 근무 (모든 매장)
public record TodayShiftResponse(
        LocalDate date,
        List<ShiftResponse> shifts
) {}
