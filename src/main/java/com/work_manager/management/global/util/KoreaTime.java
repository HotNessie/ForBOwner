package com.work_manager.management.global.util;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

// 서버 기본 시간대와 무관하게 한국 시간 기준 "오늘·지금"을 구한다
// (UTC 서버에 배포해도 오전 9시 전에 날짜가 하루 밀리지 않도록)
public final class KoreaTime {

    public static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

    private KoreaTime() {
    }

    public static LocalDate today() {
        return LocalDate.now(ZONE);
    }

    public static LocalDateTime now() {
        return LocalDateTime.now(ZONE);
    }
}
