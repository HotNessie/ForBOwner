package com.work_manager.management.domain.community.event;

import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;

// 도메인에서 발행하는 매장 활동 이벤트. 커뮤니티 리스너가 받아 피드로 기록한다
// (발주·스케줄 등 도메인은 커뮤니티를 직접 몰라도 됨 - 느슨한 결합)
public record StoreActivityEvent(
        Store store,
        User relatedUser,      // 이벤트를 유발한 유저 (없으면 null)
        SystemEventType eventType,
        String content         // 피드에 표시될 문구
) {}
