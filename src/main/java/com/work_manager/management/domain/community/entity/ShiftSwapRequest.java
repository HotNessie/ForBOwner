package com.work_manager.management.domain.community.entity;

import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

// 교대 요청(쪽지). 요청자가 자기 근무(shift)를 대상자에게 넘기려 함
// 수락 시 그 근무의 근무자를 대상자로 바꾼다. 교대면 대상자의 근무(targetShift)는 요청자에게
// 근무가 삭제되면 요청도 함께 지워진다 (DB on delete cascade)
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class ShiftSwapRequest extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "store_id", nullable = false)
    private Store store;

    // 요청자 (근무를 넘기려는 사람)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requester_id", nullable = false)
    private Employee requester;

    // 대상자 (대신 근무해줄 사람)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_id", nullable = false)
    private Employee target;

    // 요청자가 넘기려는 근무
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shift_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Shift shift;

    // 대타(SUBSTITUTE) / 교대(EXCHANGE)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SwapType type = SwapType.SUBSTITUTE;

    // 교대(EXCHANGE) 전용: 대상자가 넘겨줄 근무. 대타면 null
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_shift_id")
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Shift targetShift;

    private String message; // 쪽지 내용

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SwapStatus status = SwapStatus.PENDING;

    public void accept() {
        this.status = SwapStatus.ACCEPTED;
    }

    public void reject() {
        this.status = SwapStatus.REJECTED;
    }
}
