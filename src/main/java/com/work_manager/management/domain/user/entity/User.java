package com.work_manager.management.domain.user.entity;

import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class User extends BaseEntity implements UserDetails {

    // 이메일 가입자만 있음. 카카오로 가입하면 null
    @Column(unique = true)
    private String email;

    // BCrypt 해시. 소셜 로그인으로만 가입한 사람은 null (비밀번호 로그인 불가)
    private String password;

    @Column(nullable = false)
    private String name;

    // 전화번호 (선택). 매장 프로필 자동 생성 시 연락처로 복사된다
    @Column(unique = true)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    // 탈퇴 시각. null이면 활성 계정
    // 피드 글·PrepList 완료자 등이 이 계정을 참조하므로 행은 지우지 않고 개인정보만 지운다 (soft delete)
    private LocalDateTime deletedAt;

    // 계정 설정: 이름·전화번호 (역할은 바꿀 수 없음)
    public void updateProfile(String name, String phone) {
        this.name = name;
        this.phone = phone;
    }

    public void changePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    public boolean hasPassword() {
        return password != null;
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    // 탈퇴: 로그인 정보·개인정보를 지우고 이름은 "탈퇴한 사용자"로 표시
    //  이메일은 unique라 id 기반 더미 값으로 바꿔 같은 이메일로 재가입할 수 있게 한다
    public void withdraw(String scrambledPassword) {
        this.email = "withdrawn-" + getId() + "@deleted.local";
        this.password = scrambledPassword;
        this.name = "탈퇴한 사용자";
        this.phone = null;
        this.deletedAt = LocalDateTime.now();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getUsername() {
        return getId().toString();
    }
}
