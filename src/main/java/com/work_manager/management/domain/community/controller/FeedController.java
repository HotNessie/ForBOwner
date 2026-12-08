package com.work_manager.management.domain.community.controller;

import com.work_manager.management.domain.community.dto.FeedItemResponse;
import com.work_manager.management.domain.community.dto.FeedWriteRequest;
import com.work_manager.management.domain.community.service.FeedService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// 매장 활동 피드 (공지·채팅·시스템 이벤트). 사장·근무자 모두 접근
@RestController
@RequestMapping("/api/stores/{storeId}/feed")
@RequiredArgsConstructor
public class FeedController {

    private final FeedService feedService;

    // GET .../feed?beforeId=&size=30 - 최신순, 커서 페이징(무한 스크롤)
    @GetMapping
    public ResponseEntity<ApiResponse<List<FeedItemResponse>>> getFeed(
            @PathVariable Long storeId,
            @RequestParam(required = false) Long beforeId,
            @RequestParam(defaultValue = "30") int size,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(feedService.getFeed(storeId, beforeId, size, user)));
    }

    // POST .../feed/notices - 공지 작성
    @PostMapping("/notices")
    public ResponseEntity<ApiResponse<FeedItemResponse>> writeNotice(
            @PathVariable Long storeId,
            @Valid @RequestBody FeedWriteRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(feedService.writeNotice(storeId, request, user)));
    }

    // POST .../feed/chats - 채팅 작성
    @PostMapping("/chats")
    public ResponseEntity<ApiResponse<FeedItemResponse>> writeChat(
            @PathVariable Long storeId,
            @Valid @RequestBody FeedWriteRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(feedService.writeChat(storeId, request, user)));
    }
}
