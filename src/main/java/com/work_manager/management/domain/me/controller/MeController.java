package com.work_manager.management.domain.me.controller;

import com.work_manager.management.domain.community.dto.DeviceRegisterRequest;
import com.work_manager.management.domain.community.service.DeviceTokenService;
import com.work_manager.management.domain.employee.dto.MyJoinRequestResponse;
import com.work_manager.management.domain.employee.dto.MyProfileResponse;
import com.work_manager.management.domain.employee.dto.MyProfileUpdateRequest;
import com.work_manager.management.domain.employee.service.EmployeeLinkService;
import com.work_manager.management.domain.employee.service.EmployeeService;
import com.work_manager.management.domain.payroll.dto.PayrollResponse;
import com.work_manager.management.domain.payroll.service.PayrollService;
import com.work_manager.management.domain.shift.dto.ShiftResponse;
import com.work_manager.management.domain.shift.dto.TodayShiftResponse;
import com.work_manager.management.domain.shift.service.ShiftService;
import com.work_manager.management.domain.user.dto.WithdrawRequest;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.service.AccountWithdrawService;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

// 로그인한 근무자 본인 기준 조회 (매장 경계를 넘어 통합)
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

  private final EmployeeLinkService employeeLinkService;
  private final EmployeeService employeeService;
  private final ShiftService shiftService;
  private final DeviceTokenService deviceTokenService;
  private final PayrollService payrollService;
  private final AccountWithdrawService accountWithdrawService;

  // GET /api/me/profiles - 내가 연동된 매장 프로필 목록
  @GetMapping("/profiles")
  public ResponseEntity<ApiResponse<List<MyProfileResponse>>> getMyProfiles(
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.getMyProfiles(user)));
  }

  // GET /api/me/past-profiles - 퇴사한 매장의 내 프로필 (본인 기록 열람용)
  @GetMapping("/past-profiles")
  public ResponseEntity<ApiResponse<List<MyProfileResponse>>> getMyPastProfiles(
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.getMyPastProfiles(user)));
  }

  // GET /api/me/profiles/{employeeId}/payroll?from=&to= - 내 프로필 하나의 급여 (퇴사한 매장 포함)
  @GetMapping("/profiles/{employeeId}/payroll")
  public ResponseEntity<ApiResponse<PayrollResponse.EmployeePayroll>> getMyProfilePayroll(
      @PathVariable Long employeeId,
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(payrollService.getMyProfilePayroll(employeeId, from, to, user)));
  }

  // PUT /api/me/profiles/{employeeId} - 내 프로필 수정 (이름·포지션만)
  @PutMapping("/profiles/{employeeId}")
  public ResponseEntity<ApiResponse<MyProfileResponse>> updateMyProfile(
      @PathVariable Long employeeId,
      @Valid @RequestBody MyProfileUpdateRequest request,
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.updateMyProfile(employeeId, request, user)));
  }

  // POST /api/me/profiles/{employeeId}/resign - 이 매장 퇴사 (즉시). 매장 접근은 끊기고 본인 기록은 남음
  @PostMapping("/profiles/{employeeId}/resign")
  public ResponseEntity<ApiResponse<Void>> resign(
      @PathVariable Long employeeId,
      @AuthenticationPrincipal User user) {
    employeeService.resignBySelf(employeeId, user);
    return ResponseEntity.ok(ApiResponse.ok("퇴사 처리되었습니다."));
  }

  // GET /api/me/join-requests - 내가 보낸 매장 연동 요청 (승인 대기 중)
  @GetMapping("/join-requests")
  public ResponseEntity<ApiResponse<List<MyJoinRequestResponse>>> getMyJoinRequests(
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(employeeLinkService.getMyJoinRequests(user)));
  }

  // DELETE /api/me/join-requests/{id} - 연동 요청 취소
  @DeleteMapping("/join-requests/{requestId}")
  public ResponseEntity<ApiResponse<Void>> cancelJoinRequest(
      @PathVariable Long requestId,
      @AuthenticationPrincipal User user) {
    employeeLinkService.cancelJoinRequest(requestId, user);
    return ResponseEntity.ok(ApiResponse.ok("연동 요청을 취소했습니다."));
  }

  // GET /api/me/shifts?from=2026-07-01&to=2026-07-31
  // 여러 매장의 내 근무를 하나로 합친 개인 통합 캘린더
  @GetMapping("/shifts")
  public ResponseEntity<ApiResponse<List<ShiftResponse>>> getMyShifts(
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(shiftService.getMyShifts(from, to, user)));
  }

  // GET /api/me/payroll?storeId=1&from=2026-08-01&to=2026-08-31
  // 근무자 본인의 해당 매장 급여(예상/확정). 프론트 계산 대신 서버 집계
  @GetMapping("/payroll")
  public ResponseEntity<ApiResponse<PayrollResponse.EmployeePayroll>> getMyPayroll(
      @RequestParam Long storeId,
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(payrollService.getMyPayroll(storeId, from, to, user)));
  }

  // GET /api/me/shifts/today - 헤더 출퇴근 버튼용: 오늘 내 근무 + 퇴근 안 한 근무 (모든 매장)
  @GetMapping("/shifts/today")
  public ResponseEntity<ApiResponse<TodayShiftResponse>> getMyToday(
      @AuthenticationPrincipal User user) {
    return ResponseEntity.ok(ApiResponse.ok(shiftService.getMyToday(user)));
  }

  // POST /api/me/devices - 내 디바이스 푸시 토큰 등록
  // 앱이 Firebase SDK로 발급받은 토큰을 보내온다 (앱 시작·토큰 갱신 시마다 앱이 호출)
  @PostMapping("/devices")
  public ResponseEntity<ApiResponse<Void>> registerDevice(
      @Valid @RequestBody DeviceRegisterRequest request,
      @AuthenticationPrincipal User user) {
    deviceTokenService.register(user, request);
    return ResponseEntity.ok(ApiResponse.ok("디바이스가 등록되었습니다."));
  }

  // POST /api/me/withdraw - 회원 탈퇴 (비밀번호 또는 '탈퇴' 입력 확인). 매장 프로필은 연동만 끊긴다
  @PostMapping("/withdraw")
  public ResponseEntity<ApiResponse<Void>> withdraw(
      @Valid @RequestBody WithdrawRequest request,
      @AuthenticationPrincipal User user) {
    accountWithdrawService.withdraw(user, request);
    return ResponseEntity.ok(ApiResponse.ok("탈퇴했습니다."));
  }
}
