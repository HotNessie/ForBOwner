package com.work_manager.management.domain.community.push;

import com.work_manager.management.domain.community.entity.DeviceToken;

import java.util.List;

// 푸시 발송 추상화. 지금은 LoggingPushSender(로그만), 나중에 FirebasePushSender로 교체
// 발송 지점(피드 생성 등)은 이 인터페이스에만 의존하므로 구현체 교체 시 바뀌지 않는다
public interface PushSender {
    void send(List<DeviceToken> tokens, String title, String body);
}
