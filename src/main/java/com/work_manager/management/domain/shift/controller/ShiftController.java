package com.work_manager.management.domain.shift.controller;

import com.work_manager.management.domain.shift.dto.ShiftBulkRequest;
import com.work_manager.management.domain.shift.dto.ShiftBulkResponse;
import com.work_manager.management.domain.shift.dto.ShiftRequest;
import com.work_manager.management.domain.shift.dto.ShiftResponse;
import com.work_manager.management.domain.shift.dto.ShiftTypeRequest;
import com.work_manager.management.domain.shift.service.ShiftClockService;
import com.work_manager.management.domain.shift.service.ShiftService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

// 매장 근무(예정 + 실제). 사장은 전체, 근무자는 본인 근무만 다룬다
@RestController
@RequestMapping("/api/stores/{storeId}/shifts")
@RequiredArgsConstructor
public class ShiftController {

    private final ShiftService shiftService;
    private final ShiftClockService clockService;

    // GET .../shifts?from=2026-11-01&to=2026-11-30 (근무일 기준)
    @GetMapping
    public ResponseEntity<ApiResponse<List<ShiftResponse>>> getShifts(
            @PathVariable Long storeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(shiftService.getShifts(storeId, from, to, user)));
    }

    // 근무 한 건 등록
    @PostMapping
    public ResponseEntity<ApiResponse<ShiftResponse>> create(
            @PathVariable Long storeId,
            @Valid @RequestBody ShiftRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(shiftService.create(storeId, request, user)));
    }

    // 달력 다중 선택으로 예정 근무 일괄 생성
    @PostMapping("/bulk")
    public ResponseEntity<ApiResponse<ShiftBulkResponse>> createBulk(
            @PathVariable Long storeId,
            @Valid @RequestBody ShiftBulkRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(shiftService.createBulk(storeId, request, user)));
    }

    @PutMapping("/{shiftId}")
    public ResponseEntity<ApiResponse<ShiftResponse>> update(
            @PathVariable Long storeId,
            @PathVariable Long shiftId,
            @Valid @RequestBody ShiftRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(shiftService.update(storeId, shiftId, request, user)));
    }

    // 휴무 처리 / 휴무 취소 (사장)
    @PutMapping("/{shiftId}/type")
    public ResponseEntity<ApiResponse<ShiftResponse>> changeType(
            @PathVariable Long storeId,
            @PathVariable Long shiftId,
            @Valid @RequestBody ShiftTypeRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(shiftService.changeType(storeId, shiftId, request.type(), user)));
    }

    @DeleteMapping("/{shiftId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable Long storeId,
            @PathVariable Long shiftId,
            @AuthenticationPrincipal User user) {
        shiftService.delete(storeId, shiftId, user);
        return ResponseEntity.ok(ApiResponse.ok("근무가 삭제되었습니다."));
    }

    // 출근 버튼 (서버 시각)
    @PostMapping("/clock-in")
    public ResponseEntity<ApiResponse<ShiftResponse>> clockIn(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(clockService.clockIn(storeId, user)));
    }

    // 퇴근 버튼 (서버 시각)
    @PostMapping("/clock-out")
    public ResponseEntity<ApiResponse<ShiftResponse>> clockOut(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(clockService.clockOut(storeId, user)));
    }
}
