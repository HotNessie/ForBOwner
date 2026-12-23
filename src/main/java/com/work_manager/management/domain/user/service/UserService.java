package com.work_manager.management.domain.user.service;

import com.work_manager.management.domain.user.dto.LoginRequest;
import com.work_manager.management.domain.user.dto.RegisterRequest;
import com.work_manager.management.domain.user.dto.TokenResponse;
import com.work_manager.management.domain.user.entity.RefreshToken;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.repository.RefreshTokenRepository;
import com.work_manager.management.domain.user.repository.UserRepository;
import org.springframework.util.StringUtils;
import com.work_manager.management.global.auth.jwt.JwtTokenProvider;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true) // 기본적으로 읽기 전용 트랜잭션. 쓰기 메서드는 @Transactional 별도 선언
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Value("${jwt.refresh-token-validity-in-seconds}")
    private long refreshTokenValiditySec;

    // Spring Security가 JWT 필터에서 userId로 사용자를 조회할 때 호출
    @Override
    public UserDetails loadUserByUsername(String userId) throws UsernameNotFoundException {
        return userRepository.findById(Long.parseLong(userId))
                .filter(u -> !u.isDeleted())
                // 없는 계정·탈퇴한 계정의 남은 토큰 → 401 (필터가 CustomException을 응답으로 바꿔준다)
                .orElseThrow(() -> new CustomException(ErrorCode.INVALID_TOKEN));
    }

    // 회원가입 - OWNER(사장) 또는 EMPLOYEE(근무자)
    @Transactional
    public void register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new CustomException(ErrorCode.DUPLICATE_EMAIL);
        }
        // 전화번호는 unique 컬럼이므로 중복 방지
        if (StringUtils.hasText(request.phone()) && userRepository.existsByPhone(request.phone())) {
            throw new CustomException(ErrorCode.DUPLICATE_PHONE);
        }

        User user = User.builder()
                .email(request.email())
                .password(passwordEncoder.encode(request.password())) // BCrypt 암호화
                .name(request.name())
                .phone(StringUtils.hasText(request.phone()) ? request.phone().trim() : null) // 빈 값은 null (unique 충돌 방지)
                .role(request.role())
                .build();
        userRepository.save(user);
    }

    // 로그인 - 이메일/비밀번호 검증 후 액세스 토큰 + 리프레시 토큰 발급
    @Transactional
    public TokenResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new CustomException(ErrorCode.INVALID_CREDENTIALS));

        // 카카오로만 가입한 계정은 비밀번호가 없어 비밀번호 로그인 불가
        if (!user.hasPassword() || !passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new CustomException(ErrorCode.INVALID_CREDENTIALS);
        }

        return issueTokens(user);
    }

    // 토큰 갱신 - 리프레시 토큰을 검증하고 새로운 토큰 쌍 발급
    @Transactional
    public TokenResponse refresh(String refreshTokenValue) {
        RefreshToken stored = refreshTokenRepository.findByToken(refreshTokenValue)
                .orElseThrow(() -> new CustomException(ErrorCode.INVALID_TOKEN));

        if (stored.isExpired()) {
            refreshTokenRepository.delete(stored); // 만료된 토큰은 DB에서 제거
            throw new CustomException(ErrorCode.EXPIRED_TOKEN);
        }

        return issueTokens(stored.getUser());
    }

    // 로그아웃 - DB에서 리프레시 토큰 삭제 (이후 갱신 불가)
    @Transactional
    public void logout(Long userId) {
        userRepository.findById(userId)
                .ifPresent(refreshTokenRepository::deleteByUser);
    }

    // 액세스 토큰 + 리프레시 토큰 발급 및 DB 저장 (로그인/갱신/소셜 로그인 공통 로직)
    @Transactional
    public TokenResponse issueTokens(User user) {
        String accessToken = jwtTokenProvider.createAccessToken(user.getId());
        String refreshTokenValue = jwtTokenProvider.createRefreshToken(user.getId());
        LocalDateTime expiresAt = LocalDateTime.now().plusSeconds(refreshTokenValiditySec);

        // 기존 리프레시 토큰이 있으면 업데이트, 없으면 새로 저장 (유저당 하나만 유지)
        refreshTokenRepository.findByUser(user)
                .ifPresentOrElse(
                        rt -> rt.update(refreshTokenValue, expiresAt),
                        () -> refreshTokenRepository.save(
                                RefreshToken.builder()
                                        .user(user)
                                        .token(refreshTokenValue)
                                        .expiresAt(expiresAt)
                                        .build())
                );

        return TokenResponse.of(accessToken, refreshTokenValue);
    }
}
