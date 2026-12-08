package com.work_manager.management.domain.community.entity;

public enum FeedType {
    NOTICE, // 공지 (사장 작성)
    CHAT,   // 채팅 (멤버 작성)
    SYSTEM  // 시스템 이벤트 (자동 생성: 출퇴근·휴무·대타·합류 등). 세부는 SystemEventType
}
