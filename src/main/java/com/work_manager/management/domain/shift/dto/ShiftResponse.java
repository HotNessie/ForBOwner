package com.work_manager.management.domain.shift.dto;

import com.work_manager.management.domain.part.entity.Part;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.shift.entity.ShiftSource;
import com.work_manager.management.domain.shift.entity.ShiftStatus;
import com.work_manager.management.domain.shift.entity.ShiftType;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ShiftResponse(
        Long id,
        Long storeId,
        String storeName,
        Long employeeId,
        String employeeName,
        LocalDate workDate,
        Long partId,       // 파트 없이 만든 근무면 null
        String partName,
        LocalDateTime plannedStart, // 예정. 예정 없는 추가 근무면 null
        LocalDateTime plannedEnd,
        // ---- 실제 기록 (동료의 근무는 가려서 null/0) ----
        LocalDateTime clockIn,
        LocalDateTime clockOut, // 출근만 있으면 근무 중 (지난 날짜면 퇴근 누락)
        int breakMinutes,
        long workedMinutes,     // 근무 완료 전이면 0
        Integer hourlyWage,     // 이 근무에 적용하는 시급 (미입력이면 null)
        Long estimatedWage,     // 이 근무의 확정 급여 (시급이 있을 때만)
        ShiftSource source,     // CLOCK(버튼) | AUTO(예정대로) | MANUAL(수정됨)
        LocalDateTime editedAt,
        String memo,
        // ----
        ShiftType type,
        ShiftStatus status
) {
    // showActual=false: 근무자가 동료의 근무를 볼 때. 예정만 보여주고 실제 기록·급여는 가린다
    public static ShiftResponse of(Shift s, boolean showActual) {
        Part part = s.getPart();
        Long wage = showActual && s.getHourlyWage() != null ? s.getActualWage() : null;
        return new ShiftResponse(
                s.getId(),
                s.getStore().getId(),
                s.getStore().getName(),
                s.getEmployee().getId(),
                s.getEmployee().getName(),
                s.getWorkDate(),
                part != null ? part.getId() : null,
                part != null ? part.getName() : null,
                s.getPlannedStart(),
                s.getPlannedEnd(),
                showActual ? s.getClockIn() : null,
                showActual ? s.getClockOut() : null,
                showActual ? s.getBreakMinutes() : 0,
                showActual ? s.getWorkedMinutes() : 0,
                showActual ? s.getHourlyWage() : null,
                wage,
                showActual ? s.getSource() : null,
                showActual ? s.getEditedAt() : null,
                showActual ? s.getMemo() : null,
                s.getType(),
                s.getStatus()
        );
    }
}
