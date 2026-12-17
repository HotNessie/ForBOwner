package com.work_manager.management.domain.store.service;

import com.work_manager.management.domain.community.entity.PushScope;
import com.work_manager.management.domain.community.push.PushNotificationService;
import com.work_manager.management.domain.recipe.entity.Recipe;
import com.work_manager.management.domain.store.entity.Store;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// 매장 완전 삭제: 매장에 딸린 모든 데이터를 지운다 (되돌릴 수 없음)
//  근무자들의 이 매장 근무·급여 기록(지난 매장 포함)도 함께 사라진다
//
// 외래키 때문에 "참조하는 쪽"부터 지운다
//   교대 요청 → 발주 → 재고 별칭 → 재고 품목 → PrepList → 근무 → 파트
//   → 레시피(이미지 포함) → 피드 → 연동 요청 → 근무자 프로필 → 매장
@Service
@RequiredArgsConstructor
public class StoreDeletionService {

  // 매장 하나에 딸린 행을 지우는 순서 (엔티티 이름, 모두 store 필드를 가짐)
  private static final List<String> ORDER = List.of(
      "ShiftSwapRequest",
      "PurchaseOrder",
      "InventoryItemAlias",
      "InventoryItem",
      "PrepList",
      "Shift",
      "Part");
  private static final List<String> AFTER_RECIPES = List.of(
      "FeedItem",
      "StoreJoinRequest",
      "Employee");

  private final EntityManager em;
  private final PushNotificationService pushNotificationService;

  @Transactional
  public void delete(Store store) {
    // 지우기 전에 연동 근무자에게 알림 (매장이 갑자기 사라지지 않도록)
    pushNotificationService.notifyStore(store, PushScope.OTHER_MEMBERS, store.getOwner(),
        store.getName(), "매장이 삭제되었어요");

    em.flush();
    ORDER.forEach(entity -> bulkDelete(entity, store));

    // 레시피는 이미지 목록(별도 테이블)이 딸려 있어 엔티티 단위로 지워야 함께 삭제된다
    List<Recipe> recipes = em.createQuery("SELECT r FROM Recipe r WHERE r.store = :store", Recipe.class)
        .setParameter("store", store)
        .getResultList();
    recipes.forEach(em::remove);
    em.flush();

    AFTER_RECIPES.forEach(entity -> bulkDelete(entity, store));
    em.createQuery("DELETE FROM Store s WHERE s = :store")
        .setParameter("store", store)
        .executeUpdate();
    em.clear(); // 벌크 삭제로 지워진 행이 영속성 컨텍스트에 남지 않도록
  }

  private void bulkDelete(String entity, Store store) {
    em.createQuery("DELETE FROM " + entity + " e WHERE e.store = :store")
        .setParameter("store", store)
        .executeUpdate();
  }
}
