package com.work_manager.management.domain.user.oauth;

import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

// 카카오 로그인 서버 통신
//  1) 화면이 받은 1회용 인가 코드 → 카카오 액세스 토큰 교환
//  2) 그 토큰으로 사용자 정보(회원번호, 닉네임) 조회
//  카카오 토큰은 여기서만 쓰고 저장하지 않는다 (우리 서비스는 자체 JWT로 로그인 유지)
@Slf4j
@Component
public class KakaoClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {};

    private final RestClient restClient = RestClient.create();
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String authUri; // 기본 https://kauth.kakao.com (검증 시 가짜 서버로 바꿀 수 있게 설정값)
    private final String apiUri;  // 기본 https://kapi.kakao.com

    public KakaoClient(
            @Value("${kakao.client-id}") String clientId,
            @Value("${kakao.client-secret}") String clientSecret,
            @Value("${kakao.redirect-uri}") String redirectUri,
            @Value("${kakao.auth-uri:https://kauth.kakao.com}") String authUri,
            @Value("${kakao.api-uri:https://kapi.kakao.com}") String apiUri) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.authUri = authUri;
        this.apiUri = apiUri;
    }

    // 카카오 로그인 페이지 주소. state는 화면이 만든 임의 값 (돌아왔을 때 같은지 확인해 위조 요청을 막음)
    public String authorizeUrl(String state) {
        return UriComponentsBuilder.fromUriString(authUri + "/oauth/authorize")
                .queryParam("response_type", "code")
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("state", state)
                .encode()
                .build()
                .toUriString();
    }

    // 인가 코드 → 사용자 정보
    public KakaoUser fetchUser(String code) {
        try {
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("grant_type", "authorization_code");
            form.add("client_id", clientId);
            form.add("client_secret", clientSecret);
            form.add("redirect_uri", redirectUri);
            form.add("code", code);
            Map<String, Object> token = restClient.post()
                    .uri(authUri + "/oauth/token")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form)
                    .retrieve()
                    .body(MAP);
            String accessToken = token == null ? null : (String) token.get("access_token");
            if (accessToken == null) {
                throw new CustomException(ErrorCode.KAKAO_LOGIN_FAILED);
            }

            Map<String, Object> me = restClient.get()
                    .uri(apiUri + "/v2/user/me")
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(MAP);
            if (me == null || me.get("id") == null) {
                throw new CustomException(ErrorCode.KAKAO_LOGIN_FAILED);
            }
            return new KakaoUser(String.valueOf(me.get("id")), nicknameOf(me));
        } catch (RestClientException e) {
            // 코드 재사용·만료, Redirect URI 불일치, 키 오류 등 (원인은 서버 로그로만)
            log.warn("[Kakao] 로그인 실패: {}", e.getMessage());
            throw new CustomException(ErrorCode.KAKAO_LOGIN_FAILED);
        }
    }

    // kakao_account.profile.nickname (동의하지 않았으면 null)
    private static String nicknameOf(Map<String, Object> me) {
        if (me.get("kakao_account") instanceof Map<?, ?> account
                && account.get("profile") instanceof Map<?, ?> profile
                && profile.get("nickname") instanceof String nickname) {
            return nickname;
        }
        return null;
    }

    public record KakaoUser(String id, String nickname) {}
}
