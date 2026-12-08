package com.work_manager.management.domain.shift.entity;

// 근무의 특이사항 구분
public enum ShiftType {
    REGULAR, // 일반 근무
    EXTRA,   // 추가 근무 (예정 없이 출근했거나 추가로 넣은 근무)
    OFF      // 휴무 (예정됐던 근무를 쉼. 행은 이력으로 남기고 급여에서 뺀다)
}
