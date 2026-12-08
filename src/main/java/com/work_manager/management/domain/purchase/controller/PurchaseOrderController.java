package com.work_manager.management.domain.purchase.controller;

import com.work_manager.management.domain.purchase.dto.ForecastResponse;
import com.work_manager.management.domain.purchase.dto.PurchaseOrderRequest;
import com.work_manager.management.domain.purchase.dto.PurchaseOrderResponse;
import com.work_manager.management.domain.purchase.dto.ReceiveRequest;
import com.work_manager.management.domain.purchase.entity.PurchaseStatus;
import com.work_manager.management.domain.purchase.service.PurchaseForecastService;
import com.work_manager.management.domain.purchase.service.PurchaseOrderService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 발주 이력 관리 (예측의 원천 데이터)
@RestController
@RequestMapping("/api/stores/{storeId}/purchase-orders")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private final PurchaseOrderService purchaseOrderService;
    private final PurchaseForecastService purchaseForecastService;

    // GET .../purchase-orders/forecast - 발주 예측 (권장 발주일 빠른 순)
    @GetMapping("/forecast")
    public ResponseEntity<ApiResponse<List<ForecastResponse>>> forecast(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseForecastService.forecast(storeId, user)));
    }

    // GET .../purchase-orders?status=ORDERED  (status 없으면 전체)
    @GetMapping
    public ResponseEntity<ApiResponse<List<PurchaseOrderResponse>>> getOrders(
            @PathVariable Long storeId,
            @RequestParam(required = false) PurchaseStatus status,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseOrderService.getOrders(storeId, status, user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> createOrder(
            @PathVariable Long storeId,
            @Valid @RequestBody PurchaseOrderRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(purchaseOrderService.createOrder(storeId, request, user)));
    }

    @PutMapping("/{orderId}")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> updateOrder(
            @PathVariable Long storeId,
            @PathVariable Long orderId,
            @Valid @RequestBody PurchaseOrderRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseOrderService.updateOrder(storeId, orderId, request, user)));
    }

    // PATCH .../{orderId}/receive - 입고 처리 (입고일 기록)
    @PatchMapping("/{orderId}/receive")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> receive(
            @PathVariable Long storeId,
            @PathVariable Long orderId,
            @Valid @RequestBody ReceiveRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseOrderService.receive(storeId, orderId, request, user)));
    }

    // PATCH .../{orderId}/cancel-receive - 입고 취소
    @PatchMapping("/{orderId}/cancel-receive")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> cancelReceive(
            @PathVariable Long storeId,
            @PathVariable Long orderId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseOrderService.cancelReceive(storeId, orderId, user)));
    }

    @DeleteMapping("/{orderId}")
    public ResponseEntity<ApiResponse<Void>> deleteOrder(
            @PathVariable Long storeId,
            @PathVariable Long orderId,
            @AuthenticationPrincipal User user) {
        purchaseOrderService.deleteOrder(storeId, orderId, user);
        return ResponseEntity.ok(ApiResponse.ok("발주 내역이 삭제되었습니다."));
    }
}
