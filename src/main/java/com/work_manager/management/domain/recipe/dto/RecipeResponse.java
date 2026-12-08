package com.work_manager.management.domain.recipe.dto;

import com.work_manager.management.domain.recipe.entity.Recipe;
import com.work_manager.management.domain.recipe.entity.RecipeType;

import java.time.LocalDateTime;
import java.util.List;

public record RecipeResponse(
        Long id,
        String title,
        String content,
        List<String> imageUrls,
        String category,
        RecipeType type,
        String shareCode,               // 공유 코드 (발급 안 했으면 null)
        LocalDateTime shareCodeExpiresAt, // 공유 코드 만료 시각 (발급 후 3일)
        LocalDateTime updatedAt
) {
    public static RecipeResponse from(Recipe recipe) {
        return new RecipeResponse(
                recipe.getId(),
                recipe.getTitle(),
                recipe.getContent(),
                recipe.getImageUrls(),
                recipe.getCategory(),
                recipe.getType(),
                recipe.getShareCode(),
                recipe.getShareCodeExpiresAt(),
                recipe.getUpdatedAt()
        );
    }
}
