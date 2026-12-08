package com.work_manager.management.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// @Scheduled 작업 활성화 (준비 리스트 자정 이월 등)
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
