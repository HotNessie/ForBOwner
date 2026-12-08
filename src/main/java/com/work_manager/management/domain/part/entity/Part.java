package com.work_manager.management.domain.part.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalTime;

// 매장별 근무 파트(시간대) 정의. 예: "오전" 09:00~14:00
// 근무를 만들 때 고르면 시간이 채워지는 입력 프리셋 + 근무자 분류(달력 색) 용도
// 근무(Shift)는 시간을 복사해 저장하므로 파트 시간을 바꿔도 이미 만든 근무는 그대로다
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class Part extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    @Column(nullable = false)
    private String name; // 오전, 오후, 마감 등

    @Column(nullable = false)
    private LocalTime startTime;

    @Column(nullable = false)
    private LocalTime endTime;

    // 달력에서 파트 표시 순서 (오전 → 오후 → 마감)
    @Builder.Default
    private int displayOrder = 0;

    public void update(String name, LocalTime startTime, LocalTime endTime, int displayOrder) {
        this.name = name;
        this.startTime = startTime;
        this.endTime = endTime;
        this.displayOrder = displayOrder;
    }
}
