package com.work_manager.management.domain.community.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

// 피드에 올리는 시스템 이벤트 종류. 각 이벤트는 "기본" 푸시 정책(defaultPushScope)을 가진다.
// 피드가 복잡해지지 않도록 아래 이벤트만 올린다 (근무 추가·시간 변경·기록 수정·자동 확정 등은 올리지 않음)
// 푸시는 "인색하게": 지금은 대타 성사만 당사자에게 보낸다. 앱 알림을 붙일 때 다시 정한다
@Getter
@RequiredArgsConstructor
public enum SystemEventType {
    CLOCK_IN(PushScope.NONE),         // 출근 (버튼으로 누른 것만)
    CLOCK_OUT(PushScope.NONE),        // 퇴근 (버튼으로 누른 것만)
    SHIFT_OFF(PushScope.NONE),        // 휴무 처리·취소 (사장)
    SUBSTITUTE(PushScope.NONE),       // 대타: 사장이 근무의 근무자를 바꿈
    SHIFT_DELETED(PushScope.NONE),    // 근무 삭제 (사장 또는 본인)
    SWAP_ACCEPTED(PushScope.TARGET_ONLY), // 대타 요청 성사 (요청자에게는 SwapRequestService가 직접 푸시)
    MEMBER_JOINED(PushScope.NONE),    // 근무자 합류 (연동 승인)
    MEMBER_LEFT(PushScope.NONE),      // 근무자 퇴사
    RECIPE_ADDED(PushScope.NONE);     // 레시피·메뉴얼 새로 등록 (수정은 올리지 않음)

    // 초기 기본 푸시 정책. 나중에 사용자 설정으로 대체 가능 (지금은 이 값으로 동작)
    private final PushScope defaultPushScope;
}
