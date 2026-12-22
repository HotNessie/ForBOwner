package com.work_manager.management.domain.user.oauth;

import com.work_manager.management.domain.user.dto.OAuthLoginResponse;
import com.work_manager.management.domain.user.dto.OAuthSignupRequest;
import com.work_manager.management.domain.user.dto.TokenResponse;
import com.work_manager.management.domain.user.entity.SocialAccount;
import com.work_manager.management.domain.user.entity.SocialProvider;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.domain.user.repository.SocialAccountRepository;
import com.work_manager.management.domain.user.repository.UserRepository;
import com.work_manager.management.domain.user.service.UserService;
import com.work_manager.management.global.auth.jwt.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// 소셜 로그인·가입
//  로그인: 카카오 회원번호로 연결된 유저가 있으면 우리 JWT 발급
//  가입:   없으면 가입 토큰을 주고, 화면에서 역할·이름을 받아 유저 + 연결을 만든다
//  같은 이메일의 기존 계정과 자동으로 합치지 않는다 (남의 이메일로 계정을 가로채는 것 방지)
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OAuthService {

    private final KakaoClient kakaoClient;
    private final SocialAccountRepository socialAccountRepository;
    private final UserRepository userRepository;
    private final UserService userService;
    private final JwtTokenProvider jwtTokenProvider;

    public String kakaoAuthorizeUrl(String state) {
        return kakaoClient.authorizeUrl(state);
    }

    @Transactional
    public OAuthLoginResponse loginWithKakao(String code) {
        KakaoClient.KakaoUser kakao = kakaoClient.fetchUser(code);
        return socialAccountRepository.findByProviderAndProviderUserId(SocialProvider.KAKAO, kakao.id())
                .map(sa -> OAuthLoginResponse.login(userService.issueTokens(sa.getUser())))
                .orElseGet(() -> OAuthLoginResponse.signupRequired(
                        jwtTokenProvider.createSignupToken(SocialProvider.KAKAO.name(), kakao.id()),
                        kakao.nickname()));
    }

    @Transactional
    public TokenResponse signup(OAuthSignupRequest request) {
        String[] claims = jwtTokenProvider.parseSignupToken(request.signupToken());
        SocialProvider provider = SocialProvider.valueOf(claims[0]);
        String providerUserId = claims[1];

        // 가입 버튼을 두 번 누른 경우 등: 이미 연결돼 있으면 그 계정으로 로그인
        var existing = socialAccountRepository.findByProviderAndProviderUserId(provider, providerUserId);
        if (existing.isPresent()) {
            return userService.issueTokens(existing.get().getUser());
        }

        User user = userRepository.save(User.builder()
                .name(request.name().trim())
                .role(request.role())
                .build());
        socialAccountRepository.save(SocialAccount.builder()
                .user(user)
                .provider(provider)
                .providerUserId(providerUserId)
                .build());
        return userService.issueTokens(user);
    }

    // 계정에 연결된 소셜 로그인 목록 (내 정보 표시용)
    public List<SocialProvider> providersOf(User user) {
        return socialAccountRepository.findAllByUser(user).stream().map(SocialAccount::getProvider).toList();
    }
}
