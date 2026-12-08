package com.work_manager.management.domain.community.dto;

import com.work_manager.management.domain.community.entity.FeedItem;
import com.work_manager.management.domain.community.entity.FeedType;
import com.work_manager.management.domain.community.entity.SystemEventType;

import java.time.LocalDateTime;

public record FeedItemResponse(
        Long id,
        FeedType type,
        SystemEventType systemEventType, // SYSTEM일 때만 (프론트 아이콘용)
        Long authorId,
        String authorName,
        String content,
        LocalDateTime createdAt
) {
    public static FeedItemResponse from(FeedItem item) {
        return new FeedItemResponse(
                item.getId(),
                item.getType(),
                item.getSystemEventType(),
                item.getAuthor() != null ? item.getAuthor().getId() : null,
                item.getAuthor() != null ? item.getAuthor().getName() : null,
                item.getContent(),
                item.getCreatedAt()
        );
    }
}
