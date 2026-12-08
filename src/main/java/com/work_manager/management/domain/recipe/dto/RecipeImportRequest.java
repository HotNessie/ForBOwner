package com.work_manager.management.domain.recipe.dto;

import jakarta.validation.constraints.NotBlank;

// 공유 코드로 다른 매장 레시피를 내 매장으로 가져오기
public record RecipeImportRequest(
        @NotBlank(message = "공유 코드는 필수입니다.")
        String shareCode
) {}
