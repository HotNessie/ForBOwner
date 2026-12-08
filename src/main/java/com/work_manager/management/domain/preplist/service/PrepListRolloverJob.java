package com.work_manager.management.domain.preplist.service;

import com.work_manager.management.domain.preplist.repository.PrepListRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;

// 준비 리스트 이월: 날짜가 지난 미완료 항목을 오늘로 옮긴다
//  - 매일 자정(한국 시간) 실행
//  - 서버 기동 시에도 1회 실행 (자정에 서버가 꺼져 있었던 경우 보정)
@Slf4j
@Component
@RequiredArgsConstructor
public class PrepListRolloverJob {

  public static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

  private final PrepListRepository prepListRepository;

  @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Seoul")
  public void rollOverAtMidnight() {
    rollOver();
  }

  @EventListener(ApplicationReadyEvent.class)
  public void rollOverOnStartup() {
    rollOver();
  }

  // 트랜잭션은 리포지토리 메서드에 걸려 있음 (같은 클래스 안 자기 호출이라 여기 @Transactional은 적용되지 않음)
  public void rollOver() {
    int moved = prepListRepository.rollOverUnfinished(LocalDate.now(ZONE));
    if (moved > 0) {
      log.info("[PrepListRollover] 지난 미완료 준비 리스트 {}건을 오늘로 이월", moved);
    }
  }
}
