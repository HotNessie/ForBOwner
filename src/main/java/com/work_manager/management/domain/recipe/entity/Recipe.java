package com.work_manager.management.domain.recipe.entity;

import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.global.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Builder
@AllArgsConstructor
public class Recipe extends BaseEntity {

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "store_id", nullable = false)
  private Store store;

  @Column(nullable = false)
  private String title;

  // 레시피/메뉴얼 본문 (마크다운 또는 HTML 형식으로 저장 가능)
  @Column(columnDefinition = "TEXT", nullable = false)
  private String content;

  // 첨부 이미지 URL 목록 (여러 장 가능). 실제 파일 업로드는 별도 저장소 사용, 여기엔 URL만 보관
  @ElementCollection
  @CollectionTable(name = "recipe_image", joinColumns = @JoinColumn(name = "recipe_id"))
  @Column(name = "image_url")
  @Builder.Default
  private List<String> imageUrls = new ArrayList<>();

  // 카테고리 (예: "커피", "디저트", "청소", "오픈절차" 등 자유 입력)
  private String category;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false)
  private RecipeType type;

  // 공유 코드의 유효 기간(일). 발급 후 이 기간 동안만 import 가능
  public static final int SHARE_CODE_VALID_DAYS = 3;

  // 공유 코드. 발급하면 다른 매장이 이 코드로 레시피를 복제해 갈 수 있다 (복제본은 코드 없음)
  @Column(unique = true)
  private String shareCode;

  // 공유 코드 발급 시각. 만료 판정 기준
  private LocalDateTime shareCodeIssuedAt;

  public void update(String title, String content, List<String> imageUrls, String category, RecipeType type) {
    this.title = title;
    this.content = content;
    this.imageUrls = imageUrls != null ? imageUrls : new ArrayList<>();
    this.category = category;
    this.type = type;
  }

  public void assignShareCode(String shareCode) {
    this.shareCode = shareCode;
    this.shareCodeIssuedAt = LocalDateTime.now();
  }

  // 공유 코드가 발급됐고 아직 만료되지 않았는지
  public boolean isShareCodeValid() {
    return shareCode != null && shareCodeIssuedAt != null
            && shareCodeIssuedAt.plusDays(SHARE_CODE_VALID_DAYS).isAfter(LocalDateTime.now());
  }

  // 공유 코드 만료 시각 (미발급이면 null)
  public LocalDateTime getShareCodeExpiresAt() {
    return shareCodeIssuedAt != null ? shareCodeIssuedAt.plusDays(SHARE_CODE_VALID_DAYS) : null;
  }
}
