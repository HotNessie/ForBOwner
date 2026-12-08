package com.work_manager.management.domain.community.service;

import com.work_manager.management.domain.community.dto.DeviceRegisterRequest;
import com.work_manager.management.domain.community.entity.DeviceToken;
import com.work_manager.management.domain.community.repository.DeviceTokenRepository;
import com.work_manager.management.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DeviceTokenService {

    private final DeviceTokenRepository deviceTokenRepository;

    // 디바이스 토큰 등록. 같은 토큰이 이미 있으면 소유자만 갱신(기기 재로그인 대응)
    @Transactional
    public void register(User user, DeviceRegisterRequest request) {
        deviceTokenRepository.findByToken(request.token())
                .ifPresentOrElse(
                        existing -> existing.reassign(user),
                        () -> deviceTokenRepository.save(DeviceToken.builder()
                                .user(user)
                                .token(request.token())
                                .platform(request.platform())
                                .build()));
    }
}
