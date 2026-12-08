package com.work_manager.management.domain.preplist.dto;

import com.work_manager.management.domain.preplist.entity.PrepList;
import com.work_manager.management.domain.preplist.entity.PrepListPriority;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record PrepListResponse(
        Long id,
        String title,
        boolean completed,
        LocalDateTime completedAt,
        Long completedByUserId,
        String completedByName,
        LocalDate dueDate,
        PrepListPriority priority,
        Long assignedToEmployeeId,
        String assignedToEmployeeName,
        LocalDateTime createdAt
) {
    public static PrepListResponse from(PrepList prepList) {
        return new PrepListResponse(
                prepList.getId(),
                prepList.getTitle(),
                prepList.isCompleted(),
                prepList.getCompletedAt(),
                prepList.getCompletedBy() != null ? prepList.getCompletedBy().getId() : null,
                prepList.getCompletedBy() != null ? prepList.getCompletedBy().getName() : null,
                prepList.getDueDate(),
                prepList.getPriority(),
                prepList.getAssignedTo() != null ? prepList.getAssignedTo().getId() : null,
                prepList.getAssignedTo() != null ? prepList.getAssignedTo().getName() : null,
                prepList.getCreatedAt()
        );
    }
}
