package com.work_manager.management.domain.employee.controller;

import com.work_manager.management.domain.employee.dto.EmployeeRequest;
import com.work_manager.management.domain.employee.dto.EmployeeResponse;
import com.work_manager.management.domain.employee.dto.MemberResponse;
import com.work_manager.management.domain.employee.service.EmployeeLinkService;
import com.work_manager.management.domain.employee.service.EmployeeService;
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
@RequestMapping("/api/stores/{storeId}/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;
    private final EmployeeLinkService employeeLinkService;

    // GET /api/stores/{storeId}/employees?all=true 로 퇴직자 포함 전체 조회 가능
    @GetMapping
    public ResponseEntity<ApiResponse<List<EmployeeResponse>>> getEmployees(
            @PathVariable Long storeId,
            @RequestParam(defaultValue = "false") boolean all,
            @AuthenticationPrincipal User user) {
        List<EmployeeResponse> employees = all
                ? employeeService.getAllEmployees(storeId, user)
                : employeeService.getActiveEmployees(storeId, user);
        return ResponseEntity.ok(ApiResponse.ok(employees));
    }

    // GET /api/stores/{storeId}/employees/members - 매장 멤버 목록 (사장+근무자, 대타/교대 대상 선택용)
    @GetMapping("/members")
    public ResponseEntity<ApiResponse<List<MemberResponse>>> getMembers(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.getMembers(storeId, user)));
    }

    @GetMapping("/{employeeId}")
    public ResponseEntity<ApiResponse<EmployeeResponse>> getEmployee(
            @PathVariable Long storeId,
            @PathVariable Long employeeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.getEmployee(storeId, employeeId, user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<EmployeeResponse>> createEmployee(
            @PathVariable Long storeId,
            @Valid @RequestBody EmployeeRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(employeeService.createEmployee(storeId, request, user)));
    }

    @PutMapping("/{employeeId}")
    public ResponseEntity<ApiResponse<EmployeeResponse>> updateEmployee(
            @PathVariable Long storeId,
            @PathVariable Long employeeId,
            @Valid @RequestBody EmployeeRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(employeeService.updateEmployee(storeId, employeeId, request, user)));
    }

    // DELETE → 실제 삭제가 아닌 INACTIVE 처리
    @DeleteMapping("/{employeeId}")
    public ResponseEntity<ApiResponse<Void>> deactivateEmployee(
            @PathVariable Long storeId,
            @PathVariable Long employeeId,
            @AuthenticationPrincipal User user) {
        employeeService.deactivateEmployee(storeId, employeeId, user);
        return ResponseEntity.ok(ApiResponse.ok("알바생이 퇴직 처리되었습니다."));
    }

    // POST .../{employeeId}/unlink - 계정 연동 해제 (프로필·근무 기록은 남음)
    @PostMapping("/{employeeId}/unlink")
    public ResponseEntity<ApiResponse<Void>> unlink(
            @PathVariable Long storeId,
            @PathVariable Long employeeId,
            @AuthenticationPrincipal User user) {
        employeeLinkService.unlink(storeId, employeeId, user);
        return ResponseEntity.ok(ApiResponse.ok("연동을 해제했습니다."));
    }
}
