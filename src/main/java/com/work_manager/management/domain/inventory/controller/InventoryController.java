package com.work_manager.management.domain.inventory.controller;

import com.work_manager.management.domain.inventory.dto.AliasRequest;
import com.work_manager.management.domain.inventory.dto.InventoryBulkRequest;
import com.work_manager.management.domain.inventory.dto.InventoryItemRequest;
import com.work_manager.management.domain.inventory.dto.InventoryItemResponse;
import com.work_manager.management.domain.inventory.service.InventoryService;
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
@RequestMapping("/api/stores/{storeId}/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    // GET /api/stores/{storeId}/inventory - 재고 목록
    @GetMapping
    public ResponseEntity<ApiResponse<List<InventoryItemResponse>>> getItems(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getItems(storeId, user)));
    }

    // POST /api/stores/{storeId}/inventory - 상세 단건 등록
    @PostMapping
    public ResponseEntity<ApiResponse<InventoryItemResponse>> createDetail(
            @PathVariable Long storeId,
            @Valid @RequestBody InventoryItemRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(inventoryService.createDetail(storeId, request, user)));
    }

    // POST /api/stores/{storeId}/inventory/bulk - 간편 일괄 등록 (텍스트 뭉텅이)
    @PostMapping("/bulk")
    public ResponseEntity<ApiResponse<List<InventoryItemResponse>>> createBulk(
            @PathVariable Long storeId,
            @Valid @RequestBody InventoryBulkRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(inventoryService.createBulk(storeId, request, user)));
    }

    @PutMapping("/{itemId}")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> updateItem(
            @PathVariable Long storeId,
            @PathVariable Long itemId,
            @Valid @RequestBody InventoryItemRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.updateItem(storeId, itemId, request, user)));
    }

    // POST .../inventory/{itemId}/aliases - 품목에 별칭 연결
    @PostMapping("/{itemId}/aliases")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> addAlias(
            @PathVariable Long storeId,
            @PathVariable Long itemId,
            @Valid @RequestBody AliasRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(inventoryService.addAlias(storeId, itemId, request, user)));
    }

    // DELETE .../inventory/{itemId}/aliases/{aliasId} - 별칭 해제
    @DeleteMapping("/{itemId}/aliases/{aliasId}")
    public ResponseEntity<ApiResponse<InventoryItemResponse>> removeAlias(
            @PathVariable Long storeId,
            @PathVariable Long itemId,
            @PathVariable Long aliasId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.removeAlias(storeId, itemId, aliasId, user)));
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<ApiResponse<Void>> deleteItem(
            @PathVariable Long storeId,
            @PathVariable Long itemId,
            @AuthenticationPrincipal User user) {
        inventoryService.deleteItem(storeId, itemId, user);
        return ResponseEntity.ok(ApiResponse.ok("재고 품목이 삭제되었습니다."));
    }
}
