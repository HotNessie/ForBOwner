package com.work_manager.management.domain.user.service;

import com.work_manager.management.domain.user.dto.AccountUpdateRequest;
import com.work_manager.management.domain.user.dto.PasswordChangeRequest;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.repository.UserRepository;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

// 계정 설정: 이름·전화번호 수정, 비밀번호 변경
//  역할(사장/근무자)은 바꿀 수 없다 (사용자 결정)
@Service
@RequiredArgsConstructor
@Transactional
public class AccountService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public User update(User principal, AccountUpdateRequest request) {
        User user = reload(principal);
        String phone = StringUtils.hasText(request.phone()) ? request.phone().trim() : null;
        // 전화번호는 unique 컬럼: 다른 사람이 쓰는 번호면 거절
        if (phone != null && !phone.equals(user.getPhone()) && userRepository.existsByPhone(phone)) {
            throw new CustomException(ErrorCode.DUPLICATE_PHONE);
        }
        user.updateProfile(request.name().trim(), phone);
        return user;
    }

    public void changePassword(User principal, PasswordChangeRequest request) {
        User user = reload(principal);
        if (!user.hasPassword()) {
            throw new CustomException(ErrorCode.NO_PASSWORD_LOGIN);
        }
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new CustomException(ErrorCode.WRONG_PASSWORD);
        }
        user.changePassword(passwordEncoder.encode(request.newPassword()));
    }

    // principal은 필터에서 읽은 객체라 이 트랜잭션에서 다시 조회해 변경을 반영한다
    private User reload(User principal) {
        return userRepository.findById(principal.getId())
                .orElseThrow(() -> new CustomException(ErrorCode.INVALID_TOKEN));
    }
}
