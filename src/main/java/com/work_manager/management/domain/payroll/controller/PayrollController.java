package com.work_manager.management.domain.payroll.controller;

import com.work_manager.management.domain.payroll.dto.PayrollResponse;
import com.work_manager.management.domain.payroll.service.PayrollService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

// 급여 집계 (사장) - 예상(스케줄) + 확정(근무내역)
@RestController
@RequestMapping("/api/stores/{storeId}/payroll")
@RequiredArgsConstructor
public class PayrollController {

    private final PayrollService payrollService;

    // GET /api/stores/{storeId}/payroll?from=2026-08-01&to=2026-08-31
    @GetMapping
    public ResponseEntity<ApiResponse<PayrollResponse>> getPayroll(
            @PathVariable Long storeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(payrollService.getPayroll(storeId, from, to, user)));
    }
}
