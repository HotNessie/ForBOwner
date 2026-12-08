package com.work_manager.management.domain.community.dto;

import com.work_manager.management.domain.community.entity.DevicePlatform;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

// 앱이 발급받은 푸시 토큰을 서버에 등록
public record DeviceRegisterRequest(
        @NotBlank(message = "디바이스 토큰은 필수입니다.")
        String token,

        @NotNull(message = "플랫폼은 필수입니다. (FCM 또는 APNS)")
        DevicePlatform platform
) {}
