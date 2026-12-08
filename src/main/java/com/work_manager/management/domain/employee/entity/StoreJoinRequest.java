package com.work_manager.management.domain.employee.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

// 근무자 계정의 매장 연동 요청 (매장 검색 → 요청 → 사장 승인)
// 대기 중인 요청만 저장한다: 승인·거절·취소하면 행을 지운다 (결과는 프로필 연동 여부로 남음)
@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(name = "uk_join_request_store_user", columnNames = {"store_id", "user_id"}))
public class StoreJoinRequest extends BaseEntity {

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "store_id", nullable = false)
  @OnDelete(action = OnDeleteAction.CASCADE)
  private Store store;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id", nullable = false)
  @OnDelete(action = OnDeleteAction.CASCADE)
  private User user;
}
