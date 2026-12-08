package com.work_manager.management.domain.community.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 매장 활동 피드 항목. 공지·채팅·시스템 이벤트가 한 타임라인에 쌓인다
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class FeedItem extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    // 작성자. 공지/채팅은 사람, 시스템 이벤트는 관련 유저(없으면 null)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id")
    private User author;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FeedType type;

    // SYSTEM 타입일 때만 세부 이벤트 종류 (프론트 아이콘·푸시 정책 결정)
    @Enumerated(EnumType.STRING)
    private SystemEventType systemEventType;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    public void updateContent(String content) {
        this.content = content;
    }
}
