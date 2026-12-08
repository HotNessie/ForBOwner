package com.work_manager.management.domain.community.controller;

import com.work_manager.management.domain.community.dto.SwapRequestCreate;
import com.work_manager.management.domain.community.dto.SwapRequestResponse;
import com.work_manager.management.domain.community.service.SwapRequestService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 교대 쪽지 (근무자 간). 수락 시 대타가 달력에 자동 반영
@RestController
@RequestMapping("/api/stores/{storeId}/swap-requests")
@RequiredArgsConstructor
public class SwapRequestController {

    private final SwapRequestService swapRequestService;

    // GET - 내가 보냈거나 받은 교대 요청
    @GetMapping
    public ResponseEntity<ApiResponse<List<SwapRequestResponse>>> getMyRequests(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(swapRequestService.getMyRequests(storeId, user)));
    }

    // POST - 교대 요청 보내기
    @PostMapping
    public ResponseEntity<ApiResponse<SwapRequestResponse>> create(
            @PathVariable Long storeId,
            @Valid @RequestBody SwapRequestCreate request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(swapRequestService.create(storeId, request, user)));
    }

    // POST /{id}/accept - 수락 (대상자만)
    @PostMapping("/{swapId}/accept")
    public ResponseEntity<ApiResponse<SwapRequestResponse>> accept(
            @PathVariable Long storeId,
            @PathVariable Long swapId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(swapRequestService.accept(storeId, swapId, user)));
    }

    // POST /{id}/reject - 거절 (대상자만)
    @PostMapping("/{swapId}/reject")
    public ResponseEntity<ApiResponse<SwapRequestResponse>> reject(
            @PathVariable Long storeId,
            @PathVariable Long swapId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(swapRequestService.reject(storeId, swapId, user)));
    }

    // DELETE /{id} - 철회 (요청자만, 응답 대기 중일 때만)
    @DeleteMapping("/{swapId}")
    public ResponseEntity<ApiResponse<Void>> withdraw(
            @PathVariable Long storeId,
            @PathVariable Long swapId,
            @AuthenticationPrincipal User user) {
        swapRequestService.withdraw(storeId, swapId, user);
        return ResponseEntity.ok(ApiResponse.ok("교대 요청을 철회했습니다."));
    }
}
