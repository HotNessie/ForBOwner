package com.work_manager.management.domain.preplist.dto;

import com.work_manager.management.domain.preplist.entity.PrepListPriority;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record PrepListRequest(
        @NotBlank(message = "PrepList 제목은 필수입니다.")
        String title,

        LocalDate dueDate,

        PrepListPriority priority,

        Long assignedToEmployeeId // null이면 매장 공통 PrepList
) {}
