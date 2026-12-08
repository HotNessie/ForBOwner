package com.work_manager.management.domain.shift.dto;

import com.work_manager.management.domain.shift.entity.ShiftType;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

// 달력에서 여러 날짜를 골라 예정 근무를 한 번에 생성 (날짜 수 x 근무자 수 만큼 생성)
public record ShiftBulkRequest(
        @NotEmpty(message = "날짜를 하나 이상 선택하세요.")
        @Size(max = 62, message = "한 번에 최대 62일까지 생성할 수 있습니다.")
        List<LocalDate> dates,

        List<Long> employeeIds, // 사장만 사용 (근무자는 항상 본인)

        Long partId, // 시간은 아래 값을 저장 (프론트가 파트 시간으로 채워 보냄)

        @NotNull(message = "시작 시각은 필수입니다.")
        LocalTime startTime,

        @NotNull(message = "종료 시각은 필수입니다.")
        LocalTime endTime,

        ShiftType type // 비우면 REGULAR
) {}
