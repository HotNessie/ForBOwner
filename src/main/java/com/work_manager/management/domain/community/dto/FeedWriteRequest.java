package com.work_manager.management.domain.community.dto;

import jakarta.validation.constraints.NotBlank;

// 공지/채팅 작성 요청 (시스템 이벤트는 서버가 자동 생성하므로 여기 없음)
public record FeedWriteRequest(
        @NotBlank(message = "내용은 필수입니다.")
        String content
) {}
