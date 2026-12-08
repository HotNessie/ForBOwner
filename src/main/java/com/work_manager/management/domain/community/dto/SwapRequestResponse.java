package com.work_manager.management.domain.community.dto;

import com.work_manager.management.domain.community.entity.ShiftSwapRequest;
import com.work_manager.management.domain.community.entity.SwapStatus;
import com.work_manager.management.domain.community.entity.SwapType;
import com.work_manager.management.domain.shift.entity.Shift;

import java.time.LocalDate;

public record SwapRequestResponse(
        Long id,
        SwapType type,
        Long requesterEmployeeId,
        String requesterName,
        Long targetEmployeeId,
        String targetName,
        Long shiftId,
        LocalDate date,
        String shiftLabel, // "오전 09:00~14:00" (파트 없으면 시간만)
        // 교대(EXCHANGE) 전용: 맞바꿀 대상자의 근무 (대타면 null)
        Long targetShiftId,
        LocalDate targetDate,
        String targetShiftLabel,
        String message,
        SwapStatus status
) {
    public static SwapRequestResponse from(ShiftSwapRequest s) {
        Shift t = s.getTargetShift();
        return new SwapRequestResponse(
                s.getId(),
                s.getType(),
                s.getRequester().getId(),
                s.getRequester().getName(),
                s.getTarget().getId(),
                s.getTarget().getName(),
                s.getShift().getId(),
                s.getShift().getWorkDate(),
                s.getShift().getLabel(),
                t != null ? t.getId() : null,
                t != null ? t.getWorkDate() : null,
                t != null ? t.getLabel() : null,
                s.getMessage(),
                s.getStatus()
        );
    }
}
