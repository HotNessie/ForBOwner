package com.work_manager.management.domain.community.entity;

import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 유저의 디바이스 푸시 토큰. 푸시 발송 시 "이 유저의 폰 주소"로 사용
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class DeviceToken extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // 기기별 푸시 토큰 (앱이 Firebase SDK로 발급, 재설치 시 갱신)
    @Column(unique = true, nullable = false, length = 512)
    private String token;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DevicePlatform platform;

    // 같은 기기를 다른 유저가 재등록할 때 소유자 이동 (기기 공유/재로그인)
    public void reassign(User user) {
        this.user = user;
    }
}
