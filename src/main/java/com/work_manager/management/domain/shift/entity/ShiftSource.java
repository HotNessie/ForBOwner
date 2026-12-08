package com.work_manager.management.domain.shift.entity;

// 실제 근무 시각(출근·퇴근)이 어떻게 기록됐는지 (화면 표시: "버튼 기록", "예정대로", "수정됨")
// 아직 실제 기록이 없으면 null
public enum ShiftSource {
    CLOCK,  // 출근·퇴근 버튼으로 서버 시각이 기록됨
    AUTO,   // 기록 없이 지난 근무를 자정 작업이 예정 시각 그대로 확정함
    MANUAL  // 사람이 직접 입력하거나 수정함
}
