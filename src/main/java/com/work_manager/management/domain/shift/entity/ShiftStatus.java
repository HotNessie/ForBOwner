package com.work_manager.management.domain.shift.entity;

// 근무 진행 상태
//  - 근무 중은 따로 두지 않고 PLANNED + 출근 시각만 있음(퇴근 없음)으로 판단한다
//  - 지난 날짜인데 출근만 있고 퇴근이 없으면 "퇴근 누락" (자동 확정하지 않고 사람이 퇴근 시각을 입력)
public enum ShiftStatus {
    PLANNED, // 예정 (아직 근무 전이거나 근무 중)
    DONE     // 근무 완료 (출근·퇴근 시각이 모두 있음, 확정 급여에 반영)
}
