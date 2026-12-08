package com.work_manager.management.domain.part.dto;

import com.work_manager.management.domain.part.entity.Part;

import java.time.LocalTime;

public record PartResponse(
        Long id,
        String name,
        LocalTime startTime,
        LocalTime endTime,
        int displayOrder
) {
    public static PartResponse from(Part part) {
        return new PartResponse(
                part.getId(),
                part.getName(),
                part.getStartTime(),
                part.getEndTime(),
                part.getDisplayOrder()
        );
    }
}
