package com.work_manager.management.domain.inventory.service;

import com.work_manager.management.domain.inventory.dto.AliasRequest;
import com.work_manager.management.domain.inventory.dto.InventoryBulkRequest;
import com.work_manager.management.domain.inventory.dto.InventoryItemRequest;
import com.work_manager.management.domain.inventory.dto.InventoryItemResponse;
import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.inventory.entity.InventoryItemAlias;
import com.work_manager.management.domain.inventory.entity.InventoryMode;
import com.work_manager.management.domain.inventory.repository.InventoryItemAliasRepository;
import com.work_manager.management.domain.inventory.repository.InventoryItemRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InventoryService {

    private final InventoryItemRepository inventoryRepository;
    private final InventoryItemAliasRepository aliasRepository;
    private final StoreService storeService;

    // 품목 목록 + 각 품목의 별칭 (매장 별칭을 한 번에 조회해 품목별로 묶음 → N+1 방지)
    public List<InventoryItemResponse> getItems(Long storeId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        Map<Long, List<InventoryItemAlias>> aliasesByItem = aliasRepository.findAllByStore(store).stream()
                .collect(Collectors.groupingBy(a -> a.getItem().getId()));
        return inventoryRepository.findAllByStoreOrderByNameAsc(store).stream()
                .map(item -> InventoryItemResponse.from(item, aliasesByItem.getOrDefault(item.getId(), List.of())))
                .toList();
    }

    // 별칭 연결: 발주 입력명이 기존 품목과 다를 때 사용자가 "이건 이 품목"이라고 직접 연결
    @Transactional
    public InventoryItemResponse addAlias(Long storeId, Long itemId, AliasRequest request, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        InventoryItem item = findItemInStore(itemId, store);
        String normalized = InventoryItemAlias.normalize(request.alias());

        // 매장의 다른(또는 같은) 품목 이름과 겹치거나, 이미 어떤 품목의 별칭이면 거절
        boolean nameTaken = inventoryRepository.findAllByStoreOrderByNameAsc(store).stream()
                .anyMatch(i -> InventoryItemAlias.normalize(i.getName()).equals(normalized));
        if (nameTaken || aliasRepository.existsByStoreAndNormalized(store, normalized)) {
            throw new CustomException(ErrorCode.ALIAS_CONFLICT);
        }

        aliasRepository.save(InventoryItemAlias.builder()
                .store(store)
                .item(item)
                .alias(request.alias().trim())
                .normalized(normalized)
                .build());
        return InventoryItemResponse.from(item, aliasRepository.findAllByItem(item));
    }

    // 별칭 해제 (잘못 연결했을 때)
    @Transactional
    public InventoryItemResponse removeAlias(Long storeId, Long itemId, Long aliasId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        InventoryItem item = findItemInStore(itemId, store);
        InventoryItemAlias alias = aliasRepository.findByIdAndItem(aliasId, item)
                .orElseThrow(() -> new CustomException(ErrorCode.ALIAS_NOT_FOUND));
        aliasRepository.delete(alias);
        aliasRepository.flush();
        return InventoryItemResponse.from(item, aliasRepository.findAllByItem(item));
    }

    // 상세(DETAIL) 단건 등록
    @Transactional
    public InventoryItemResponse createDetail(Long storeId, InventoryItemRequest request, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        InventoryItem item = InventoryItem.builder()
                .store(store)
                .name(request.name())
                .mode(InventoryMode.DETAIL)
                .category(request.category())
                .supplier(request.supplier())
                .unit(request.unit())
                .memo(request.memo())
                .build();
        return InventoryItemResponse.from(inventoryRepository.save(item));
    }

    // 간편(SIMPLE) 일괄 등록 - 텍스트를 쉼표/줄바꿈으로 나눠 이름만 있는 품목 여러 개 생성
    @Transactional
    public List<InventoryItemResponse> createBulk(Long storeId, InventoryBulkRequest request, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);

        List<InventoryItem> items = Arrays.stream(request.rawText().split("[,\\n]"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(name -> InventoryItem.builder()
                        .store(store)
                        .name(name)
                        .mode(InventoryMode.SIMPLE)
                        .build())
                .toList();

        if (items.isEmpty()) {
            throw new CustomException(ErrorCode.EMPTY_INVENTORY_TEXT);
        }

        return inventoryRepository.saveAll(items).stream()
                .map(InventoryItemResponse::from)
                .toList();
    }

    // 수정 (간편 → 상세 승격 포함: 세부 정보를 채우면 DETAIL로 전환)
    @Transactional
    public InventoryItemResponse updateItem(Long storeId, Long itemId, InventoryItemRequest request, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        InventoryItem item = findItemInStore(itemId, store);
        item.update(request.name(), request.category(), request.supplier(),
                request.unit(), request.memo());
        return InventoryItemResponse.from(item, aliasRepository.findAllByItem(item));
    }

    @Transactional
    public void deleteItem(Long storeId, Long itemId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        InventoryItem item = findItemInStore(itemId, store);
        try {
            // 별칭은 품목에 딸린 데이터라 함께 정리. 발주 이력 때문에 삭제가 막히면 예외로 트랜잭션 전체가 롤백돼 별칭도 복원됨
            aliasRepository.deleteAllByItem(item);
            inventoryRepository.delete(item);
            inventoryRepository.flush(); // 발주 이력이 참조 중이면 여기서 FK 위반 발생
        } catch (DataIntegrityViolationException e) {
            throw new CustomException(ErrorCode.INVENTORY_ITEM_IN_USE);
        }
    }

    // 다른 도메인(PrepList 재고 연동)에서 재사용
    public InventoryItem findItemInStore(Long itemId, Store store) {
        return inventoryRepository.findByIdAndStore(itemId, store)
                .orElseThrow(() -> new CustomException(ErrorCode.INVENTORY_ITEM_NOT_FOUND));
    }
}
