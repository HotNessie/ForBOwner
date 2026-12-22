package com.work_manager.management.domain.user.service;

import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.event.StoreActivityEvent;
import com.work_manager.management.domain.community.repository.DeviceTokenRepository;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.employee.repository.StoreJoinRequestRepository;
import com.work_manager.management.domain.store.repository.StoreRepository;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.dto.WithdrawRequest;
import com.work_manager.management.domain.user.repository.RefreshTokenRepository;
import com.work_manager.management.domain.user.repository.SocialAccountRepository;
import com.work_manager.management.domain.user.repository.UserRepository;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

// 회원 탈퇴
//  - 계정 행은 남기고 개인정보만 지운다 (피드 글·PrepList 완료자 등이 계정을 참조하기 때문)
//  - 매장 프로필은 연동만 끊는다 (프로필·근무 기록·급여는 매장에 남음)
//  - 운영 중인 매장이 있는 사장은 탈퇴 불가 (매장을 먼저 정리)
@Service
@RequiredArgsConstructor
public class AccountWithdrawService {

  private final UserRepository userRepository;
  private final StoreRepository storeRepository;
  private final EmployeeRepository employeeRepository;
  private final StoreJoinRequestRepository joinRequestRepository;
  private final RefreshTokenRepository refreshTokenRepository;
  private final DeviceTokenRepository deviceTokenRepository;
  private final SocialAccountRepository socialAccountRepository;
  private final PasswordEncoder passwordEncoder;
  private final ApplicationEventPublisher publisher;

  @Transactional
  public void withdraw(User principal, WithdrawRequest request) {
    // principal은 필터에서 읽은 객체라 이 트랜잭션에서 다시 조회해 변경을 반영한다
    User user = userRepository.findById(principal.getId())
        .orElseThrow(() -> new CustomException(ErrorCode.INVALID_TOKEN));
    // 본인 확인: 비밀번호가 있으면 비밀번호, 카카오로만 가입했으면 "탈퇴" 입력
    if (user.hasPassword()) {
      if (request.password() == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
        throw new CustomException(ErrorCode.WRONG_PASSWORD);
      }
    } else if (!"탈퇴".equals(request.confirmText() == null ? null : request.confirmText().trim())) {
      throw new CustomException(ErrorCode.WITHDRAW_CONFIRM_REQUIRED);
    }
    if (storeRepository.existsByOwner(user)) {
      throw new CustomException(ErrorCode.OWNER_HAS_STORES);
    }

    // 모든 프로필(퇴사한 매장 포함)에서 계정 연결 제거. 현재 멤버인 매장에만 피드 알림
    for (Employee e : employeeRepository.findAllByLinkedUser(user)) {
      boolean member = e.getLinkStatus() == LinkStatus.LINKED;
      e.detachAccount();
      if (!member) {
        continue;
      }
      publisher.publishEvent(new StoreActivityEvent(e.getStore(), null, SystemEventType.MEMBER_LEFT,
          e.getName() + "님이 계정을 탈퇴해 연동이 해제됐어요"));
    }

    joinRequestRepository.deleteAllByUser(user);
    refreshTokenRepository.deleteByUser(user);
    deviceTokenRepository.deleteAllByUser(user);
    socialAccountRepository.deleteAllByUser(user); // 같은 카카오 계정으로 새로 가입할 수 있게
    user.withdraw(passwordEncoder.encode(UUID.randomUUID().toString()));
  }
}
