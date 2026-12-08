package com.work_manager.management.domain.recipe.dto;

import com.work_manager.management.domain.recipe.entity.RecipeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record RecipeRequest(
        @NotBlank(message = "제목은 필수입니다.")
        String title,

        @NotBlank(message = "내용은 필수입니다.")
        String content,

        List<String> imageUrls, // 첨부 이미지 URL 목록 (선택, 여러 장 가능)

        String category,

        @NotNull(message = "타입은 필수입니다. (RECIPE 또는 MANUAL)")
        RecipeType type
) {}
