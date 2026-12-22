package com.work_manager.management.domain.user.controller;

import com.work_manager.management.domain.user.dto.AuthorizeUrlResponse;
import com.work_manager.management.domain.user.dto.LoginRequest;
import com.work_manager.management.domain.user.dto.OAuthLoginRequest;
import com.work_manager.management.domain.user.dto.OAuthLoginResponse;
import com.work_manager.management.domain.user.dto.OAuthSignupRequest;
import com.work_manager.management.domain.user.dto.RegisterRequest;
import com.work_manager.management.domain.user.dto.TokenResponse;
import com.work_manager.management.domain.user.dto.UserInfoResponse;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.oauth.OAuthService;
import com.work_manager.management.domain.user.service.UserService;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final OAuthService oAuthService;

    // POST /api/auth/register - 회원가입
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Void>> register(@Valid @RequestBody RegisterRequest request) {
        userService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("회원가입이 완료되었습니다."));
    }

    // POST /api/auth/login - 로그인 → 액세스 토큰 + 리프레시 토큰 반환
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<TokenResponse>> login(@Valid @RequestBody LoginRequest request) {
        TokenResponse tokens = userService.login(request);
        return ResponseEntity.ok(ApiResponse.ok(tokens));
    }

    // POST /api/auth/refresh - 리프레시 토큰으로 새 토큰 쌍 발급
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<TokenResponse>> refresh(@RequestParam String refreshToken) {
        TokenResponse tokens = userService.refresh(refreshToken);
        return ResponseEntity.ok(ApiResponse.ok(tokens));
    }

    // POST /api/auth/logout - 로그아웃 (리프레시 토큰 무효화)
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(@AuthenticationPrincipal User user) {
        userService.logout(user.getId());
        return ResponseEntity.ok(ApiResponse.ok("로그아웃되었습니다."));
    }

    // GET /api/auth/me - 로그인한 본인 정보 (프론트 역할 분기용)
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserInfoResponse>> me(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(UserInfoResponse.from(user, oAuthService.providersOf(user))));
    }

    // ---- 카카오 로그인 ----
    // 1) GET  /api/auth/oauth/kakao/url?state= - 카카오 로그인 페이지 주소
    // 2) POST /api/auth/oauth/kakao            - 돌아온 인가 코드로 로그인 (처음이면 가입 토큰)
    // 3) POST /api/auth/oauth/signup           - 가입 토큰 + 역할·이름으로 가입 마무리 → 토큰
    @GetMapping("/oauth/kakao/url")
    public ResponseEntity<ApiResponse<AuthorizeUrlResponse>> kakaoUrl(@RequestParam String state) {
        return ResponseEntity.ok(ApiResponse.ok(new AuthorizeUrlResponse(oAuthService.kakaoAuthorizeUrl(state))));
    }

    @PostMapping("/oauth/kakao")
    public ResponseEntity<ApiResponse<OAuthLoginResponse>> kakaoLogin(@Valid @RequestBody OAuthLoginRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(oAuthService.loginWithKakao(request.code())));
    }

    @PostMapping("/oauth/signup")
    public ResponseEntity<ApiResponse<TokenResponse>> oauthSignup(@Valid @RequestBody OAuthSignupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(oAuthService.signup(request)));
    }
}
