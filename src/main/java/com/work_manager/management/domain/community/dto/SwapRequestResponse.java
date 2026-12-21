package com.work_manager.management.domain.community.dto;

import com.work_manager.management.domain.community.entity.ShiftSwapRequest;
import com.work_manager.management.domain.community.entity.SwapStatus;

import java.time.LocalDate;

public record SwapRequestResponse(
        Long id,
        Long requesterEmployeeId,
        String requesterName,
        Long targetEmployeeId,
        String targetName,
        Long shiftId,
        LocalDate date,
        String shiftLabel, // "오전 09:00~14:00" (파트 없으면 시간만)
        String message,
        SwapStatus status
) {
    public static SwapRequestResponse from(ShiftSwapRequest s) {
        return new SwapRequestResponse(
                s.getId(),
                s.getRequester().getId(),
                s.getRequester().getName(),
                s.getTarget().getId(),
                s.getTarget().getName(),
                s.getShift().getId(),
                s.getShift().getWorkDate(),
                s.getShift().getLabel(),
                s.getMessage(),
                s.getStatus()
        );
    }
}
