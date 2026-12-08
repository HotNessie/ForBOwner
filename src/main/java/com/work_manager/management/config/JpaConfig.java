package com.work_manager.management.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

// BaseEntity의 createdAt, updatedAt 자동 주입을 위해 필요
@Configuration
@EnableJpaAuditing
public class JpaConfig {
}
