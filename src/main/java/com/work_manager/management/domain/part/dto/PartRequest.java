package com.work_manager.management.domain.part.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record PartRequest(
        @NotBlank(message = "파트 이름은 필수입니다.")
        String name,

        @NotNull(message = "시작 시간은 필수입니다.")
        LocalTime startTime,

        @NotNull(message = "종료 시간은 필수입니다.")
        LocalTime endTime,

        Integer displayOrder // 표시 순서 (선택, 기본 0)
) {}
