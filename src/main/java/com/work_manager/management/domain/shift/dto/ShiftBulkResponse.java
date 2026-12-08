package com.work_manager.management.domain.shift.dto;

import java.util.List;

// 일괄 생성 결과. 이미 같은 근무가 있거나 재직 기간 밖이면 건너뛰고 개수만 알려준다
public record ShiftBulkResponse(
        int createdCount,
        int skippedCount,
        List<ShiftResponse> created
) {}
