package com.work_manager.management.domain.inventory.dto;

import jakarta.validation.constraints.NotBlank;

// 품목에 별칭 연결 요청
public record AliasRequest(
        @NotBlank(message = "별칭은 필수입니다.")
        String alias
) {}
