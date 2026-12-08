package com.work_manager.management.domain.preplist.controller;

import com.work_manager.management.domain.preplist.dto.PrepListRequest;
import com.work_manager.management.domain.preplist.dto.PrepListResponse;
import com.work_manager.management.domain.preplist.service.PrepListService;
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
@RequestMapping("/api/stores/{storeId}/preplists")
@RequiredArgsConstructor
public class PrepListController {

    private final PrepListService prepListService;

    // GET /api/stores/{storeId}/preplists?completed=false - 미완료만 조회 (기본: 전체)
    @GetMapping
    public ResponseEntity<ApiResponse<List<PrepListResponse>>> getPrepLists(
            @PathVariable Long storeId,
            @RequestParam(required = false) Boolean completed,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(prepListService.getPrepLists(storeId, completed, user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PrepListResponse>> createPrepList(
            @PathVariable Long storeId,
            @Valid @RequestBody PrepListRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(prepListService.createPrepList(storeId, request, user)));
    }

    @PutMapping("/{prepListId}")
    public ResponseEntity<ApiResponse<PrepListResponse>> updatePrepList(
            @PathVariable Long storeId,
            @PathVariable Long prepListId,
            @Valid @RequestBody PrepListRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(prepListService.updatePrepList(storeId, prepListId, request, user)));
    }

    // PATCH /{prepListId}/toggle - 완료/미완료 토글
    @PatchMapping("/{prepListId}/toggle")
    public ResponseEntity<ApiResponse<PrepListResponse>> togglePrepList(
            @PathVariable Long storeId,
            @PathVariable Long prepListId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(prepListService.togglePrepList(storeId, prepListId, user)));
    }

    @DeleteMapping("/{prepListId}")
    public ResponseEntity<ApiResponse<Void>> deletePrepList(
            @PathVariable Long storeId,
            @PathVariable Long prepListId,
            @AuthenticationPrincipal User user) {
        prepListService.deletePrepList(storeId, prepListId, user);
        return ResponseEntity.ok(ApiResponse.ok("PrepList가 삭제되었습니다."));
    }
}
