package com.work_manager.management.domain.purchase.service;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.inventory.repository.InventoryItemRepository;
import com.work_manager.management.domain.purchase.dto.ForecastResponse;
import com.work_manager.management.domain.purchase.entity.PurchaseOrder;
import com.work_manager.management.domain.purchase.repository.PurchaseOrderRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

// 발주 예측 - 품목별 발주 이력의 "리듬"(발주 간격·양)을 분석해 다음 발주 시점/양 추천
// 리드타임은 품목에 사용자가 설정한 값(InventoryItem.leadTimeDays)을 사용
// 현재고가 아니라 발주 주기로 예측하므로 재고 입력 부담이 없다
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PurchaseForecastService {

    private final StoreService storeService;
    private final InventoryItemRepository inventoryItemRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;

    // 매장의 예측 가능한(발주 2건 이상) 품목들을 권장 발주일 빠른 순으로
    public List<ForecastResponse> forecast(Long storeId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        List<ForecastResponse> result = new ArrayList<>();

        for (InventoryItem item : inventoryItemRepository.findAllByStoreOrderByNameAsc(store)) {
            List<PurchaseOrder> orders =
                    purchaseOrderRepository.findAllByStoreAndInventoryItemOrderByOrderedDateAsc(store, item);
            if (orders.size() < 2) {
                continue; // 발주가 2건 미만이면 간격을 계산할 수 없어 예측 불가
            }
            result.add(analyze(item, orders));
        }

        result.sort(Comparator.comparing(ForecastResponse::nextExpectedDate));
        return result;
    }

    private ForecastResponse analyze(InventoryItem item, List<PurchaseOrder> orders) {
        // ① 발주 간격 평균
        long intervalSum = 0;
        for (int i = 1; i < orders.size(); i++) {
            intervalSum += ChronoUnit.DAYS.between(
                    orders.get(i - 1).getOrderedDate(), orders.get(i).getOrderedDate());
        }
        int avgInterval = (int) Math.round((double) intervalSum / (orders.size() - 1));

        // ② 마지막 발주 + 평균 간격 = 다음 예상 발주일 = 권장 발주일
        //    (발주 간격에 사장의 리드타임 감안 발주가 이미 반영되어 있어 추가 차감 불필요)
        LocalDate lastOrdered = orders.get(orders.size() - 1).getOrderedDate();
        LocalDate nextExpected = lastOrdered.plusDays(avgInterval);

        // ③ 평균 발주량
        double avgQty = orders.stream().mapToDouble(PurchaseOrder::getQuantity).average().orElse(0);

        return new ForecastResponse(
                item.getId(), item.getName(), item.getUnit(),
                orders.size(), avgInterval, lastOrdered, nextExpected, avgQty);
    }
}
