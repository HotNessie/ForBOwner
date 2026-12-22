package com.work_manager.management.domain.user.dto;

// 회원 탈퇴 본인 확인
//  - 비밀번호가 있는 계정(이메일 가입): password
//  - 카카오로만 가입한 계정: confirmText = "탈퇴"
public record WithdrawRequest(
        String password,
        String confirmText
) {}
