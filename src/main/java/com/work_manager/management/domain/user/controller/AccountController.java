package com.work_manager.management.domain.user.controller;

import com.work_manager.management.domain.user.dto.AccountUpdateRequest;
import com.work_manager.management.domain.user.dto.PasswordChangeRequest;
import com.work_manager.management.domain.user.dto.UserInfoResponse;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.oauth.OAuthService;
import com.work_manager.management.domain.user.service.AccountService;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

// 계정 설정 (본인). 탈퇴는 MeController의 /api/me/withdraw
@RestController
@RequestMapping("/api/me/account")
@RequiredArgsConstructor
public class AccountController {

    private final AccountService accountService;
    private final OAuthService oAuthService;

    // PATCH /api/me/account - 이름·전화번호 수정 → 바뀐 내 정보
    @PatchMapping
    public ResponseEntity<ApiResponse<UserInfoResponse>> update(
            @Valid @RequestBody AccountUpdateRequest request,
            @AuthenticationPrincipal User user) {
        User updated = accountService.update(user, request);
        return ResponseEntity.ok(ApiResponse.ok(UserInfoResponse.from(updated, oAuthService.providersOf(updated))));
    }

    // POST /api/me/account/password - 비밀번호 변경 (이메일 가입 계정만)
    @PostMapping("/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @Valid @RequestBody PasswordChangeRequest request,
            @AuthenticationPrincipal User user) {
        accountService.changePassword(user, request);
        return ResponseEntity.ok(ApiResponse.ok("비밀번호를 변경했습니다."));
    }
}
