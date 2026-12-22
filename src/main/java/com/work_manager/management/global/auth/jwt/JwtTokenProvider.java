package com.work_manager.management.global.auth.jwt;

import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Base64;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final SecretKey secretKey;
    private final long accessTokenValidityMs;
    private final long refreshTokenValidityMs;

    public JwtTokenProvider(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.access-token-validity-in-seconds}") long accessValiditySec,
            @Value("${jwt.refresh-token-validity-in-seconds}") long refreshValiditySec
    ) {
        byte[] keyBytes = Base64.getDecoder().decode(secret);
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.accessTokenValidityMs = accessValiditySec * 1000;
        this.refreshTokenValidityMs = refreshValiditySec * 1000;
    }

    public String createAccessToken(Long userId) {
        return createToken(userId, accessTokenValidityMs);
    }

    public String createRefreshToken(Long userId) {
        return createToken(userId, refreshTokenValidityMs);
    }

    private String createToken(Long userId, long validityMs) {
        Date now = new Date();
        return Jwts.builder()
                .subject(userId.toString())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + validityMs))
                .signWith(secretKey)
                .compact();
    }

    public Long getUserId(String token) {
        return Long.parseLong(parseClaims(token).getSubject());
    }

    public boolean validate(String token) {
        try {
            // 가입 토큰 등 종류가 붙은 토큰은 로그인 토큰으로 쓸 수 없음
            if (parseClaims(token).get(TYPE_CLAIM) != null) {
                throw new CustomException(ErrorCode.INVALID_TOKEN);
            }
            return true;
        } catch (ExpiredJwtException e) {
            throw new CustomException(ErrorCode.EXPIRED_TOKEN);
        } catch (JwtException | IllegalArgumentException e) {
            throw new CustomException(ErrorCode.INVALID_TOKEN);
        }
    }

    // ---- 소셜 가입 토큰 ----
    // 카카오 로그인은 됐지만 아직 우리 회원이 아닌 사람에게 10분짜리 토큰을 준다
    // 화면에서 역할·이름을 고른 뒤 이 토큰과 함께 가입을 마친다 (카카오 회원번호를 화면이 위조하지 못하게 서명)
    private static final String TYPE_CLAIM = "typ";
    private static final String SIGNUP_TYPE = "oauth-signup";
    private static final long SIGNUP_TOKEN_VALIDITY_MS = 10 * 60 * 1000;

    public String createSignupToken(String provider, String providerUserId) {
        Date now = new Date();
        return Jwts.builder()
                .subject(providerUserId)
                .claim(TYPE_CLAIM, SIGNUP_TYPE)
                .claim("provider", provider)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + SIGNUP_TOKEN_VALIDITY_MS))
                .signWith(secretKey)
                .compact();
    }

    // 가입 토큰 → [제공자, 제공자 회원번호]. 만료·위조·다른 종류의 토큰이면 INVALID_SIGNUP_TOKEN
    public String[] parseSignupToken(String token) {
        try {
            Claims c = parseClaims(token);
            if (!SIGNUP_TYPE.equals(c.get(TYPE_CLAIM))) {
                throw new CustomException(ErrorCode.INVALID_SIGNUP_TOKEN);
            }
            return new String[]{c.get("provider", String.class), c.getSubject()};
        } catch (JwtException | IllegalArgumentException e) {
            throw new CustomException(ErrorCode.INVALID_SIGNUP_TOKEN);
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
