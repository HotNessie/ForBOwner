package com.work_manager.management.domain.employee.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import com.work_manager.management.global.util.KoreaTime;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class Employee extends BaseEntity {

    // 소속 매장
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(nullable = false)
    private String name;

    private String phone;

    // 시급 (원 단위)
    private Integer hourlyWage;

    // 직책/포지션 (예: 홀, 주방, 카운터 등)
    private String position;

    // 입사일(등록 시 설정) ~ 퇴사일(퇴직 처리 시 설정). 달력은 이 범위 내에서만 근무를 표기
    private LocalDate hiredOn;

    private LocalDate resignedOn;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private EmployeeStatus status = EmployeeStatus.ACTIVE;

    // 연동된 근무자 계정 (없을 수 있음). 근무자의 연동 요청을 사장이 승인하면 채워짐
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "linked_user_id")
    private User linkedUser;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private LinkStatus linkStatus = LinkStatus.UNLINKED;

    // 사장의 수정 (모든 정보). 입사일은 보낸 경우에만 바꾼다
    public void update(String name, String phone, Integer hourlyWage, String position, LocalDate hiredOn) {
        this.name = name;
        this.phone = phone;
        this.hourlyWage = hourlyWage;
        this.position = position;
        if (hiredOn != null) {
            this.hiredOn = hiredOn;
        }
    }

    // 근무자 본인의 수정 (이름·포지션만. 시급·입사일은 급여와 직결돼 사장만)
    public void updateBySelf(String name, String position) {
        this.name = name;
        this.position = position;
    }

    // 퇴사: 매장 접근만 끊는다(UNLINKED). linkedUser는 남겨 본인 근무·급여 기록은 계속 볼 수 있게 한다
    //  linkedUser = 이 프로필이 누구의 것인가 (기록 주인)
    //  linkStatus = 지금 매장 멤버인가 (매장 접근 권한)
    public void deactivate() {
        this.status = EmployeeStatus.INACTIVE;
        this.resignedOn = KoreaTime.today();
        this.linkStatus = LinkStatus.UNLINKED;
    }

    // 사장이 연동 요청을 승인 → 이 프로필을 계정과 연결
    public void link(User user) {
        this.linkedUser = user;
        this.linkStatus = LinkStatus.LINKED;
    }

    // 회원 탈퇴 → 계정 연결 제거. 프로필과 근무 기록은 매장에 남는다
    public void detachAccount() {
        this.linkedUser = null;
        this.linkStatus = LinkStatus.UNLINKED;
    }
}
