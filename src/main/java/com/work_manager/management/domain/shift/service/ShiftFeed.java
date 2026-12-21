package com.work_manager.management.domain.shift.service;

import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.event.StoreActivityEvent;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.Locale;

// 근무 관련 피드 문구를 만들어 매장 활동 이벤트로 발행한다
// 피드에 올리는 근무 이벤트는 출근·퇴근·휴무·대타·삭제뿐 (근무 추가·시간 변경·기록 수정은 올리지 않음)
@Component
@RequiredArgsConstructor
public class ShiftFeed {

  private final ApplicationEventPublisher publisher;

  // "김알바님이 출근했어요"
  public void clockIn(Shift s, User actor) {
    publish(s, actor, SystemEventType.CLOCK_IN, s.getEmployee().getName() + "님이 출근했어요");
  }

  public void clockOut(Shift s, User actor) {
    publish(s, actor, SystemEventType.CLOCK_OUT, s.getEmployee().getName() + "님이 퇴근했어요");
  }

  // "12/3(수) 김알바님 오전 09:00~14:00 근무가 휴무로 바뀌었어요" / "... 휴무가 취소됐어요"
  public void off(Shift s, User actor, boolean off) {
    String what = whenOf(s) + " " + s.getEmployee().getName() + "님 " + workOf(s);
    publish(s, actor, SystemEventType.SHIFT_OFF, off ? what + "가 휴무로 바뀌었어요" : what + " 휴무가 취소됐어요");
  }

  // "12/3(수) 오전 09:00~14:00 근무: 김알바님 대신 이알바님이 일해요"
  public void substitute(Shift s, Employee before, User actor) {
    publish(s, actor, SystemEventType.SUBSTITUTE, whenOf(s) + " " + workOf(s) + ": "
        + before.getName() + "님 대신 " + s.getEmployee().getName() + "님이 일해요");
  }

  // 근무 삭제. 시스템 피드에는 작성자가 안 보이므로 지운 사람을 문구에 넣는다 (삭제 전에 호출)
  //  본인: "김알바님이 12/3(수) 오전 09:00~14:00 근무를 삭제했어요"
  //  타인: "데모사장님이 12/3(수) 김알바님 오전 09:00~14:00 근무를 삭제했어요"
  public void deleted(Shift s, User actor) {
    Employee e = s.getEmployee();
    boolean self = e.getLinkedUser() != null && e.getLinkedUser().getId().equals(actor.getId());
    String whose = self ? "" : e.getName() + "님 ";
    publish(s, actor, SystemEventType.SHIFT_DELETED,
        actor.getName() + "님이 " + whenOf(s) + " " + whose + workOf(s) + "를 삭제했어요");
  }

  private void publish(Shift s, User actor, SystemEventType type, String content) {
    publisher.publishEvent(new StoreActivityEvent(s.getStore(), actor, type, content));
  }

  // "12/3(수)"
  public static String whenOf(Shift s) {
    LocalDate d = s.getWorkDate();
    return d.getMonthValue() + "/" + d.getDayOfMonth() + "("
        + d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.KOREAN) + ")";
  }

  // "오전 09:00~14:00 근무" (예정이 없으면 "근무")
  public static String workOf(Shift s) {
    String label = s.getLabel();
    return label.isEmpty() ? "근무" : label + " 근무";
  }
}
