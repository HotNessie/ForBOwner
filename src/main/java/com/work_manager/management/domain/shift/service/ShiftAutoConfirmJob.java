package com.work_manager.management.domain.shift.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// 지난 근무 자동 확정 실행기
//  - 매일 자정(한국 시간) 실행
//  - 서버 기동 시에도 1회 실행 (자정에 서버가 꺼져 있었던 경우 보정)
// 트랜잭션은 ShiftAutoConfirmService에 있다 (같은 클래스 안에서 부르면 @Transactional이 적용되지 않으므로 분리)
@Slf4j
@Component
@RequiredArgsConstructor
public class ShiftAutoConfirmJob {

  private final ShiftAutoConfirmService autoConfirmService;

  @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Seoul")
  public void confirmAtMidnight() {
    run();
  }

  @EventListener(ApplicationReadyEvent.class)
  public void confirmOnStartup() {
    run();
  }

  private void run() {
    try {
      int count = autoConfirmService.confirmPast();
      if (count > 0) {
        log.info("[ShiftAutoConfirm] 지난 근무 {}건을 예정대로 확정", count);
      }
    } catch (Exception e) {
      log.error("[ShiftAutoConfirm] 자동 확정 실패", e);
    }
  }
}
