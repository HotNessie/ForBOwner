package com.work_manager.management.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.List;

@Configuration
public class CorsConfig {

    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration config = new CorsConfiguration();

        // 쿠키/인증 헤더를 포함한 요청 허용
        config.setAllowCredentials(true);

        // 허용할 프론트엔드 origin (Vite 기본 5173, CRA 기본 3000)
        config.setAllowedOrigins(List.of("http://localhost:5173", "http://localhost:3000"));

        // 모든 요청 헤더 허용 (Authorization, Content-Type 등)
        config.setAllowedHeaders(List.of("*"));

        // 허용할 HTTP 메서드
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));

        // 브라우저가 읽을 수 있도록 응답 헤더 노출 (JWT 토큰 갱신 시 사용)
        config.setExposedHeaders(List.of("Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        // /api/** 경로에만 CORS 정책 적용
        source.registerCorsConfiguration("/api/**", config);

        return new CorsFilter(source);
    }
}
