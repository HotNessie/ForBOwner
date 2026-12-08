package com.work_manager.management.domain.recipe.service;

import com.work_manager.management.domain.recipe.dto.RecipeRequest;
import com.work_manager.management.domain.recipe.dto.RecipeResponse;
import com.work_manager.management.domain.recipe.entity.Recipe;
import com.work_manager.management.domain.recipe.entity.RecipeType;
import com.work_manager.management.domain.recipe.repository.RecipeRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.event.StoreActivityEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RecipeService {

  private final RecipeRepository recipeRepository;
  private final StoreService storeService;
  private final ApplicationEventPublisher publisher;

  // 권한: 조회·작성·수정은 사장+LINKED 근무자 공용 / 삭제·공유코드 발급·가져오기는 사장 전용

  // type 파라미터로 RECIPE/MANUAL 필터링. null이면 전체 조회
  public List<RecipeResponse> getRecipes(Long storeId, RecipeType type, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    if (type != null) {
      return recipeRepository.findAllByStoreAndTypeOrderByTitleAsc(store, type).stream()
          .map(RecipeResponse::from)
          .toList();
    }
    return recipeRepository.findAllByStoreOrderByTypeAscTitleAsc(store).stream()
        .map(RecipeResponse::from)
        .toList();
  }

  public RecipeResponse getRecipe(Long storeId, Long recipeId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    return RecipeResponse.from(findRecipeInStore(recipeId, store));
  }

  @Transactional
  public RecipeResponse createRecipe(Long storeId, RecipeRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Recipe recipe = Recipe.builder()
        .store(store)
        .title(request.title())
        .content(request.content())
        .imageUrls(request.imageUrls() != null ? request.imageUrls() : new java.util.ArrayList<>())
        .category(request.category())
        .type(request.type())
        .build();
    Recipe saved = recipeRepository.save(recipe);
    publishAdded(saved, user);
    return RecipeResponse.from(saved);
  }

  @Transactional
  public RecipeResponse updateRecipe(Long storeId, Long recipeId, RecipeRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Recipe recipe = findRecipeInStore(recipeId, store);
    // 이미지 목록을 안 보내면 기존 값 유지 (이미지를 다루지 않는 화면에서 수정해도 지워지지 않게)
    List<String> imageUrls = request.imageUrls() != null ? request.imageUrls() : recipe.getImageUrls();
    recipe.update(request.title(), request.content(), imageUrls, request.category(), request.type());
    return RecipeResponse.from(recipe);
  }

  @Transactional
  public void deleteRecipe(Long storeId, Long recipeId, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    Recipe recipe = findRecipeInStore(recipeId, store);
    recipeRepository.delete(recipe);
  }

  // 공유 코드 발급. 유효한 코드가 이미 있으면 그대로, 없거나 만료됐으면 새로 발급(발급 시각 갱신)
  @Transactional
  public RecipeResponse generateShareCode(Long storeId, Long recipeId, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    Recipe recipe = findRecipeInStore(recipeId, store);
    if (!recipe.isShareCodeValid()) {
      recipe.assignShareCode(generateUniqueCode());
    }
    return RecipeResponse.from(recipe);
  }

  // 공유 코드로 다른 매장 레시피를 내 매장으로 복제. 복제본은 공유 코드를 갖지 않는다
  @Transactional
  public RecipeResponse importByShareCode(Long storeId, String shareCode, User owner) {
    Store store = storeService.findOwnedStore(storeId, owner);
    Recipe source = recipeRepository.findByShareCode(shareCode)
        .orElseThrow(() -> new CustomException(ErrorCode.INVALID_SHARE_CODE));

    // 발급 후 3일이 지난 코드는 만료 처리
    if (!source.isShareCodeValid()) {
      throw new CustomException(ErrorCode.EXPIRED_SHARE_CODE);
    }

    Recipe copy = Recipe.builder()
        .store(store)
        .title(source.getTitle())
        .content(source.getContent())
        .imageUrls(new ArrayList<>(source.getImageUrls()))
        .category(source.getCategory())
        .type(source.getType())
        .build();
    Recipe saved = recipeRepository.save(copy);
    publishAdded(saved, owner);
    return RecipeResponse.from(saved);
  }

  // 8자리 공유 코드 생성 (충돌 시 재시도)
  private String generateUniqueCode() {
    String code;
    do {
      code = UUID.randomUUID().toString().substring(0, 8);
    } while (recipeRepository.existsByShareCode(code));
    return code;
  }

  private Recipe findRecipeInStore(Long recipeId, Store store) {
    return recipeRepository.findByIdAndStore(recipeId, store)
        .orElseThrow(() -> new CustomException(ErrorCode.RECIPE_NOT_FOUND));
  }

  // 피드: 레시피·메뉴얼 새로 등록 (수정은 올리지 않음). "새 메뉴얼: 마감 청소 순서"
  private void publishAdded(Recipe recipe, User actor) {
    String kind = recipe.getType() == RecipeType.MANUAL ? "메뉴얼" : "레시피";
    publisher.publishEvent(new StoreActivityEvent(recipe.getStore(), actor, SystemEventType.RECIPE_ADDED,
        "새 " + kind + ": " + recipe.getTitle()));
  }
}
