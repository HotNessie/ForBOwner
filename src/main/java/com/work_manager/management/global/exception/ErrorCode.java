package com.work_manager.management.global.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    // Auth
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다."),
    INVALID_TOKEN(HttpStatus.UNAUTHORIZED, "유효하지 않은 토큰입니다."),
    EXPIRED_TOKEN(HttpStatus.UNAUTHORIZED, "만료된 토큰입니다."),
    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "이미 사용 중인 이메일입니다."),
    // 401이면 프론트가 토큰 만료로 보고 로그아웃시키므로 400
    KAKAO_LOGIN_FAILED(HttpStatus.BAD_REQUEST, "카카오 로그인에 실패했습니다. 다시 시도해주세요."),
    // 401이면 화면이 토큰 갱신·로그인 이동을 시도하므로 400으로 둔다
    INVALID_SIGNUP_TOKEN(HttpStatus.BAD_REQUEST, "가입 시간이 지났습니다. 카카오 로그인부터 다시 해주세요."),
    WITHDRAW_CONFIRM_REQUIRED(HttpStatus.BAD_REQUEST, "확인을 위해 '탈퇴'를 정확히 입력하세요."),
    NO_PASSWORD_LOGIN(HttpStatus.BAD_REQUEST, "카카오로 가입한 계정은 비밀번호가 없습니다."),
    WRONG_PASSWORD(HttpStatus.BAD_REQUEST, "비밀번호가 올바르지 않습니다."),
    OWNER_HAS_STORES(HttpStatus.CONFLICT, "운영 중인 매장이 있어 탈퇴할 수 없습니다. 매장 설정에서 매장을 먼저 삭제해주세요."),

    // Store
    STORE_NOT_FOUND(HttpStatus.NOT_FOUND, "매장을 찾을 수 없습니다."),
    STORE_ACCESS_DENIED(HttpStatus.FORBIDDEN, "해당 매장에 대한 권한이 없습니다."),

    // Part
    PART_NOT_FOUND(HttpStatus.NOT_FOUND, "파트를 찾을 수 없습니다."),

    // Employee
    EMPLOYEE_NOT_FOUND(HttpStatus.NOT_FOUND, "알바생을 찾을 수 없습니다."),
    INVALID_LINK_STATUS(HttpStatus.BAD_REQUEST, "이미 다른 계정과 연동된 프로필이거나 퇴사한 근무자입니다."),
    CANNOT_RESIGN_OWNER(HttpStatus.BAD_REQUEST, "사장 본인 프로필은 퇴사 처리할 수 없습니다."),
    JOIN_REQUEST_NOT_FOUND(HttpStatus.NOT_FOUND, "연동 요청을 찾을 수 없습니다."),
    ALREADY_STORE_MEMBER(HttpStatus.CONFLICT, "이미 연동된 매장입니다."),
    ALREADY_JOIN_REQUESTED(HttpStatus.CONFLICT, "이미 연동을 요청한 매장입니다."),
    DUPLICATE_PHONE(HttpStatus.CONFLICT, "이미 사용 중인 전화번호입니다."),

    // Shift (근무)
    SHIFT_NOT_FOUND(HttpStatus.NOT_FOUND, "근무를 찾을 수 없습니다."),
    INVALID_SHIFT(HttpStatus.BAD_REQUEST, "예정 시간(시작·종료)이나 출근 시각을 올바르게 입력하세요."),

    // PrepList
    PREP_LIST_NOT_FOUND(HttpStatus.NOT_FOUND, "PrepList를 찾을 수 없습니다."),

    // Recipe
    RECIPE_NOT_FOUND(HttpStatus.NOT_FOUND, "레시피/메뉴얼을 찾을 수 없습니다."),
    INVALID_SHARE_CODE(HttpStatus.NOT_FOUND, "유효하지 않은 공유 코드입니다."),
    EXPIRED_SHARE_CODE(HttpStatus.GONE, "만료된 공유 코드입니다. (발급 후 3일 경과)"),

    // Inventory
    INVENTORY_ITEM_NOT_FOUND(HttpStatus.NOT_FOUND, "재고 품목을 찾을 수 없습니다."),
    ALIAS_CONFLICT(HttpStatus.CONFLICT, "이미 다른 품목의 이름이나 별칭으로 쓰이는 이름입니다."),
    ALIAS_NOT_FOUND(HttpStatus.NOT_FOUND, "별칭을 찾을 수 없습니다."),
    INVENTORY_ITEM_IN_USE(HttpStatus.CONFLICT, "발주 이력이 있는 품목은 삭제할 수 없습니다. 발주 이력은 예측에 쓰입니다."),
    EMPTY_INVENTORY_TEXT(HttpStatus.BAD_REQUEST, "등록할 재고 품목이 없습니다."),

    // Purchase
    PURCHASE_ORDER_NOT_FOUND(HttpStatus.NOT_FOUND, "발주 내역을 찾을 수 없습니다."),

    // Community
    NOT_STORE_MEMBER(HttpStatus.FORBIDDEN, "이 매장의 근무자가 아닙니다."),
    SWAP_REQUEST_NOT_FOUND(HttpStatus.NOT_FOUND, "대타 요청을 찾을 수 없습니다."),
    NOT_SWAP_TARGET(HttpStatus.FORBIDDEN, "대타 요청의 대상자만 응답할 수 있습니다."),
    NOT_SWAP_REQUESTER(HttpStatus.FORBIDDEN, "대타 요청을 보낸 사람만 철회할 수 있습니다."),
    INVALID_SWAP_STATE(HttpStatus.BAD_REQUEST, "이미 처리된 대타 요청입니다."),
    INVALID_SWAP_SHIFT(HttpStatus.BAD_REQUEST, "대타 근무가 올바르지 않거나 요청 이후 바뀌었습니다."),

    // 출퇴근
    ALREADY_WORKING(HttpStatus.CONFLICT, "이미 출근한 상태입니다."),
    ALREADY_RECORDED(HttpStatus.CONFLICT, "이미 예정 근무 시간에 근무 기록이 있습니다."),
    NOT_WORKING(HttpStatus.BAD_REQUEST, "출근 기록이 없습니다."),
    INVALID_WORK_TIME(HttpStatus.BAD_REQUEST, "시작과 종료 시각이 같을 수 없습니다.");

    private final HttpStatus httpStatus;
    private final String message;
}
