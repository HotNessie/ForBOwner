package com.work_manager.management.domain.recipe.controller;

import com.work_manager.management.domain.recipe.dto.RecipeImportRequest;
import com.work_manager.management.domain.recipe.dto.RecipeRequest;
import com.work_manager.management.domain.recipe.dto.RecipeResponse;
import com.work_manager.management.domain.recipe.entity.RecipeType;
import com.work_manager.management.domain.recipe.service.RecipeService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stores/{storeId}/recipes")
@RequiredArgsConstructor
public class RecipeController {

    private final RecipeService recipeService;

    // GET /api/stores/{storeId}/recipes?type=RECIPE - 레시피만 조회
    // GET /api/stores/{storeId}/recipes?type=MANUAL - 메뉴얼만 조회
    // GET /api/stores/{storeId}/recipes - 전체 조회
    @GetMapping
    public ResponseEntity<ApiResponse<List<RecipeResponse>>> getRecipes(
            @PathVariable Long storeId,
            @RequestParam(required = false) RecipeType type,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(recipeService.getRecipes(storeId, type, user)));
    }

    @GetMapping("/{recipeId}")
    public ResponseEntity<ApiResponse<RecipeResponse>> getRecipe(
            @PathVariable Long storeId,
            @PathVariable Long recipeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(recipeService.getRecipe(storeId, recipeId, user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RecipeResponse>> createRecipe(
            @PathVariable Long storeId,
            @Valid @RequestBody RecipeRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(recipeService.createRecipe(storeId, request, user)));
    }

    @PutMapping("/{recipeId}")
    public ResponseEntity<ApiResponse<RecipeResponse>> updateRecipe(
            @PathVariable Long storeId,
            @PathVariable Long recipeId,
            @Valid @RequestBody RecipeRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(recipeService.updateRecipe(storeId, recipeId, request, user)));
    }

    @DeleteMapping("/{recipeId}")
    public ResponseEntity<ApiResponse<Void>> deleteRecipe(
            @PathVariable Long storeId,
            @PathVariable Long recipeId,
            @AuthenticationPrincipal User user) {
        recipeService.deleteRecipe(storeId, recipeId, user);
        return ResponseEntity.ok(ApiResponse.ok("레시피/메뉴얼이 삭제되었습니다."));
    }

    // POST .../{recipeId}/share - 공유 코드 발급 (발급 후 3일간 유효)
    @PostMapping("/{recipeId}/share")
    public ResponseEntity<ApiResponse<RecipeResponse>> generateShareCode(
            @PathVariable Long storeId,
            @PathVariable Long recipeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(recipeService.generateShareCode(storeId, recipeId, user)));
    }

    // POST .../import - 공유 코드로 다른 매장 레시피를 내 매장으로 복제
    @PostMapping("/import")
    public ResponseEntity<ApiResponse<RecipeResponse>> importByShareCode(
            @PathVariable Long storeId,
            @Valid @RequestBody RecipeImportRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(recipeService.importByShareCode(storeId, request.shareCode(), user)));
    }
}
