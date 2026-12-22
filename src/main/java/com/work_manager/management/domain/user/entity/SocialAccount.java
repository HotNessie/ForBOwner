package com.work_manager.management.domain.user.entity;

import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 소셜 로그인 연결. "카카오 회원번호 123 = 우리 서비스 유저 7"
//  한 유저에 제공자별로 하나씩 연결할 수 있다 (나중에 카카오 + 구글 동시 연결)
//  탈퇴하면 연결을 지워서, 같은 카카오 계정으로 다시 가입할 수 있게 한다
@Entity
@Table(uniqueConstraints = {
        @UniqueConstraint(columnNames = {"provider", "provider_user_id"}),
        @UniqueConstraint(columnNames = {"user_id", "provider"}),
})
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class SocialAccount extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SocialProvider provider;

    // 제공자 쪽 회원번호 (카카오: 회원번호)
    @Column(name = "provider_user_id", nullable = false)
    private String providerUserId;
}
