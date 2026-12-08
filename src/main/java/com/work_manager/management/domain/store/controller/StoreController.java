package com.work_manager.management.domain.store.controller;

import com.work_manager.management.domain.store.dto.StoreRequest;
import com.work_manager.management.domain.store.dto.StoreResponse;
import com.work_manager.management.domain.store.service.StoreService;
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
@RequestMapping("/api/stores")
@RequiredArgsConstructor
public class StoreController {

    private final StoreService storeService;

    // GET /api/stores - 내 매장 목록
    @GetMapping
    public ResponseEntity<ApiResponse<List<StoreResponse>>> getMyStores(
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(storeService.getMyStores(user)));
    }

    // GET /api/stores/{storeId} - 매장 상세
    @GetMapping("/{storeId}")
    public ResponseEntity<ApiResponse<StoreResponse>> getStore(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(storeService.getStore(storeId, user)));
    }

    // POST /api/stores - 매장 등록
    @PostMapping
    public ResponseEntity<ApiResponse<StoreResponse>> createStore(
            @Valid @RequestBody StoreRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(storeService.createStore(request, user)));
    }

    // PUT /api/stores/{storeId} - 매장 수정
    @PutMapping("/{storeId}")
    public ResponseEntity<ApiResponse<StoreResponse>> updateStore(
            @PathVariable Long storeId,
            @Valid @RequestBody StoreRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(storeService.updateStore(storeId, request, user)));
    }

    // DELETE /api/stores/{storeId} - 매장 삭제
    @DeleteMapping("/{storeId}")
    public ResponseEntity<ApiResponse<Void>> deleteStore(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        storeService.deleteStore(storeId, user);
        return ResponseEntity.ok(ApiResponse.ok("매장이 삭제되었습니다."));
    }
}
