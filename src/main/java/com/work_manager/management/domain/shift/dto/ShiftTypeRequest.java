package com.work_manager.management.domain.shift.dto;

import com.work_manager.management.domain.shift.entity.ShiftType;
import jakarta.validation.constraints.NotNull;

// 휴무 처리 / 휴무 취소 (사장)
public record ShiftTypeRequest(
        @NotNull(message = "근무 구분은 필수입니다. (REGULAR/EXTRA/OFF)")
        ShiftType type
) {}
