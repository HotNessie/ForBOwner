package com.work_manager.management.domain.shift.dto;

import com.work_manager.management.domain.shift.entity.ShiftType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.time.LocalDate;
import java.time.LocalTime;

// 근무 한 건 등록·수정 (예정 + 실제를 한 번에)
// 시각은 근무일 기준 "HH:mm". 종료가 시작보다 이르면 다음 날로 계산 (22:00~02:00)
public record ShiftRequest(
        Long employeeId, // 사장만 사용 (근무자는 항상 본인). 수정 시 바꾸면 대타 처리

        @NotNull(message = "근무일은 필수입니다.")
        LocalDate workDate,

        Long partId,

        // 예정 (둘 다 비우면 예정 없는 추가 근무)
        LocalTime plannedStart,
        LocalTime plannedEnd,

        // 실제 (출근을 비우면 실제 기록 없음)
        LocalTime clockIn,
        LocalTime clockOut, // 비우면 근무 중

        @PositiveOrZero(message = "휴게 시간은 0 이상이어야 합니다.")
        int breakMinutes,

        String memo,

        ShiftType type // 비우면 등록 시 자동(예정 있으면 REGULAR, 없으면 EXTRA), 수정 시 기존 값 유지
) {}
