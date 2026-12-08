package com.work_manager.management.domain.store.entity;

import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

// 영업시간은 별도로 두지 않고 Part(요일+시간대)로 표현한다
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class Store extends BaseEntity {

    @Column(nullable = false)
    private String name;

    private String address;

    private String phone;

    // 기본 시급. 연동 승인으로 근무자 프로필을 새로 만들 때 이 값을 시급으로 넣는다 (없으면 시급 미입력)
    private Integer defaultHourlyWage;

    // 매장 소유자 (사장님). 한 사장님이 여러 매장을 가질 수 있음
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    public void update(String name, String address, String phone, Integer defaultHourlyWage) {
        this.name = name;
        this.address = address;
        this.phone = phone;
        this.defaultHourlyWage = defaultHourlyWage;
    }
}
