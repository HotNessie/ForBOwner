package com.work_manager.management.domain.community.event;

import com.work_manager.management.domain.community.service.FeedService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

// 도메인이 발행한 활동 이벤트를 받아 피드로 기록. 발행자와 같은 트랜잭션에서 동기 실행
// (발주가 롤백되면 피드도 함께 롤백되어 일관성 유지)
@Component
@RequiredArgsConstructor
public class StoreActivityListener {

    private final FeedService feedService;

    @EventListener
    public void onStoreActivity(StoreActivityEvent event) {
        feedService.recordSystemEvent(
                event.store(), event.relatedUser(), event.eventType(), event.content());
    }
}
