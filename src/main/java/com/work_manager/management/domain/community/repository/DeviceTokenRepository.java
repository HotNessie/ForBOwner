package com.work_manager.management.domain.community.repository;

import com.work_manager.management.domain.community.entity.DeviceToken;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DeviceTokenRepository extends JpaRepository<DeviceToken, Long> {
    Optional<DeviceToken> findByToken(String token);

    // 대상 유저들의 모든 디바이스 토큰 (푸시 발송 대상 조회)
    List<DeviceToken> findAllByUserIn(Collection<User> users);

    void deleteAllByUser(User user);
}
