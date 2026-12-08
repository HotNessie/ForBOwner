package com.work_manager.management.domain.employee.controller;

import com.work_manager.management.domain.employee.dto.JoinApproveRequest;
import com.work_manager.management.domain.employee.dto.JoinRequestResponse;
import com.work_manager.management.domain.employee.dto.MyJoinRequestResponse;
import com.work_manager.management.domain.employee.dto.MyProfileResponse;
import com.work_manager.management.domain.employee.dto.StoreSearchResponse;
import com.work_manager.management.domain.employee.service.EmployeeLinkService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 매장 연동: 근무자의 매장 검색·연동 요청, 사장의 승인·거절
@RestController
@RequestMapping("/api/stores")
@RequiredArgsConstructor
public class JoinRequestController {

    private final EmployeeLinkService employeeLinkService;

    // GET /api/stores/search?q=카페 - 매장명으로 검색 (주소 함께, 최대 20개)
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<StoreSearchResponse>>> search(
            @RequestParam(required = false) String q,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.searchStores(q, user)));
    }

    // POST /api/stores/{storeId}/join-requests - 연동 요청 (근무자)
    @PostMapping("/{storeId}/join-requests")
    public ResponseEntity<ApiResponse<MyJoinRequestResponse>> request(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(employeeLinkService.requestJoin(storeId, user)));
    }

    // GET /api/stores/{storeId}/join-requests - 대기 중인 연동 요청 (사장)
    @GetMapping("/{storeId}/join-requests")
    public ResponseEntity<ApiResponse<List<JoinRequestResponse>>> list(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.getJoinRequests(storeId, user)));
    }

    // POST .../{requestId}/approve - 승인 (사장). body.employeeId: 연결할 기존 프로필, 없으면 새로 생성
    @PostMapping("/{storeId}/join-requests/{requestId}/approve")
    public ResponseEntity<ApiResponse<MyProfileResponse>> approve(
            @PathVariable Long storeId,
            @PathVariable Long requestId,
            @RequestBody(required = false) JoinApproveRequest body,
            @AuthenticationPrincipal User user) {
        Long employeeId = body != null ? body.employeeId() : null;
        return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.approve(storeId, requestId, employeeId, user)));
    }

    // POST .../{requestId}/reject - 거절 (사장)
    @PostMapping("/{storeId}/join-requests/{requestId}/reject")
    public ResponseEntity<ApiResponse<Void>> reject(
            @PathVariable Long storeId,
            @PathVariable Long requestId,
            @AuthenticationPrincipal User user) {
        employeeLinkService.reject(storeId, requestId, user);
        return ResponseEntity.ok(ApiResponse.ok("연동 요청을 거절했습니다."));
    }
}
