package com.work_manager.management.domain.recipe.repository;

import com.work_manager.management.domain.recipe.entity.Recipe;
import com.work_manager.management.domain.recipe.entity.RecipeType;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RecipeRepository extends JpaRepository<Recipe, Long> {
    List<Recipe> findAllByStoreOrderByTypeAscTitleAsc(Store store);
    // RECIPE 또는 MANUAL 타입별 필터링
    List<Recipe> findAllByStoreAndTypeOrderByTitleAsc(Store store, RecipeType type);
    Optional<Recipe> findByIdAndStore(Long id, Store store);

    // 공유 코드로 조회 (import 대상 탐색)
    Optional<Recipe> findByShareCode(String shareCode);
    boolean existsByShareCode(String shareCode);
}
