package com.work_manager.management.domain.community.push;

import com.work_manager.management.domain.community.entity.DeviceToken;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;

// 임시 구현 - 실제 발송 대신 로그만 남긴다. Firebase 연동 준비되면 FirebasePushSender로 교체
@Slf4j
@Component
public class LoggingPushSender implements PushSender {

    @Override
    public void send(List<DeviceToken> tokens, String title, String body) {
        if (tokens.isEmpty()) {
            return;
        }
        log.info("[PUSH] {}건 발송 (미연동, 로그만) - title='{}', body='{}'", tokens.size(), title, body);
    }
}
