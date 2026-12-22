package com.work_manager.management.domain.user.dto;

// 소셜 로그인 결과
//  - LOGIN: 이미 가입된 사람 → tokens로 바로 로그인
//  - SIGNUP_REQUIRED: 처음 온 사람 → 화면에서 역할·이름을 고른 뒤 signupToken으로 가입 (nickname은 이름 기본값)
public record OAuthLoginResponse(
        Status status,
        TokenResponse tokens,
        String signupToken,
        String nickname
) {
    public enum Status { LOGIN, SIGNUP_REQUIRED }

    public static OAuthLoginResponse login(TokenResponse tokens) {
        return new OAuthLoginResponse(Status.LOGIN, tokens, null, null);
    }

    public static OAuthLoginResponse signupRequired(String signupToken, String nickname) {
        return new OAuthLoginResponse(Status.SIGNUP_REQUIRED, null, signupToken, nickname);
    }
}
