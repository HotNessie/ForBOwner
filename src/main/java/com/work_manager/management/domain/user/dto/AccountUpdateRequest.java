package com.work_manager.management.domain.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// 계정 정보 수정: 이름(필수), 전화번호(선택, 비우면 삭제)
//  계정 이름만 바뀌고 매장별 프로필 이름은 그대로 (매장마다 따로 관리)
public record AccountUpdateRequest(
        @NotBlank(message = "이름은 필수입니다.")
        @Size(max = 30, message = "이름은 30자 이하로 입력하세요.")
        String name,

        @Pattern(regexp = "^$|^[0-9-]{9,13}$", message = "전화번호는 숫자와 - 만 입력하세요. (예: 010-1234-5678)")
        String phone
) {}
