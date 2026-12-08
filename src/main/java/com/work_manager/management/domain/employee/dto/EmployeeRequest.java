package com.work_manager.management.domain.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record EmployeeRequest(
        @NotBlank(message = "이름은 필수입니다.")
        String name,

        String phone,

        @Positive(message = "시급은 양수여야 합니다.")
        Integer hourlyWage,

        String position,

        // 입사일 (선택). 없으면 등록일(오늘)로 설정
        LocalDate hiredOn,

        // 수정 시 시급을 바꿨다면 새 시급을 적용할 첫 근무일 (선택, 없으면 오늘)
        // 이 날짜 이후 근무만 새 시급으로 계산되고, 그 이전 근무는 원래 시급을 유지한다
        LocalDate wageEffectiveFrom
) {}
