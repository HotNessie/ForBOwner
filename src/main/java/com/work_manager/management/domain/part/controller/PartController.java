package com.work_manager.management.domain.part.controller;

import com.work_manager.management.domain.part.dto.PartRequest;
import com.work_manager.management.domain.part.dto.PartResponse;
import com.work_manager.management.domain.part.service.PartService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.response.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stores/{storeId}/parts")
@RequiredArgsConstructor
public class PartController {

    private final PartService partService;

    // GET /api/stores/{storeId}/parts - 매장 파트 목록
    @GetMapping
    public ResponseEntity<ApiResponse<List<PartResponse>>> getParts(
            @PathVariable Long storeId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(partService.getParts(storeId, user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PartResponse>> createPart(
            @PathVariable Long storeId,
            @Valid @RequestBody PartRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(partService.createPart(storeId, request, user)));
    }

    @PutMapping("/{partId}")
    public ResponseEntity<ApiResponse<PartResponse>> updatePart(
            @PathVariable Long storeId,
            @PathVariable Long partId,
            @Valid @RequestBody PartRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.ok(partService.updatePart(storeId, partId, request, user)));
    }

    @DeleteMapping("/{partId}")
    public ResponseEntity<ApiResponse<Void>> deletePart(
            @PathVariable Long storeId,
            @PathVariable Long partId,
            @AuthenticationPrincipal User user) {
        partService.deletePart(storeId, partId, user);
        return ResponseEntity.ok(ApiResponse.ok("파트가 삭제되었습니다."));
    }
}
