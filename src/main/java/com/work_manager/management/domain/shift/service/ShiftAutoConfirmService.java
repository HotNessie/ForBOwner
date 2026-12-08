package com.work_manager.management.domain.shift.service;

import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.shift.repository.ShiftRepository;
import com.work_manager.management.global.util.KoreaTime;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// 지난 근무 자동 확정: 실제 기록이 하나도 없는 지난 예정 근무를 예정 시각 그대로 근무 완료 처리
//  - 출근만 하고 퇴근 안 한 근무는 건드리지 않음 (퇴근 누락 → 사람이 퇴근 시각 입력)
//  - 휴무(OFF)는 제외
//  - 조건으로 대상을 고르므로 서버가 며칠 꺼져 있었어도 다음 실행에 모두 처리된다
@Service
@RequiredArgsConstructor
public class ShiftAutoConfirmService {

  private final ShiftRepository shiftRepository;

  // 확정한 근무 수를 돌려준다
  @Transactional
  public int confirmPast() {
    LocalDateTime now = KoreaTime.now();
    List<Shift> targets = shiftRepository.findToConfirm(now.toLocalDate(), now);
    targets.forEach(Shift::confirmAsPlanned);
    return targets.size();
  }
}
