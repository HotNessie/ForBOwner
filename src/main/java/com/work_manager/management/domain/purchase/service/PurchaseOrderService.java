package com.work_manager.management.domain.purchase.service;

import com.work_manager.management.domain.inventory.entity.InventoryItem;
import com.work_manager.management.domain.inventory.service.InventoryService;
import com.work_manager.management.domain.purchase.dto.PurchaseOrderRequest;
import com.work_manager.management.domain.purchase.dto.PurchaseOrderResponse;
import com.work_manager.management.domain.purchase.dto.ReceiveRequest;
import com.work_manager.management.domain.purchase.entity.PurchaseOrder;
import com.work_manager.management.domain.purchase.entity.PurchaseStatus;
import com.work_manager.management.domain.purchase.repository.PurchaseOrderRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PurchaseOrderService {

  private final PurchaseOrderRepository purchaseOrderRepository;
  private final StoreService storeService;
  private final InventoryService inventoryService;

  // status 필터 (null이면 전체). 발주일 최신순
  public List<PurchaseOrderResponse> getOrders(Long storeId, PurchaseStatus status, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    List<PurchaseOrder> orders = (status != null)
        ? purchaseOrderRepository.findAllByStoreAndStatusOrderByOrderedDateDesc(store, status)
        : purchaseOrderRepository.findAllByStoreOrderByOrderedDateDesc(store);
    return orders.stream().map(PurchaseOrderResponse::from).toList();
  }

  @Transactional
  public PurchaseOrderResponse createOrder(Long storeId, PurchaseOrderRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    InventoryItem item = inventoryService.findItemInStore(request.inventoryItemId(), store);

    PurchaseOrder order = PurchaseOrder.builder()
        .store(store)
        .inventoryItem(item)
        .quantity(request.quantity())
        .orderedDate(request.orderedDate())
        .memo(request.memo())
        .build();
    // 발주는 피드에 남기지 않음 (품목마다 쌓여 피드가 도배되므로. 발주 내역은 발주 탭에서 확인)
    return PurchaseOrderResponse.from(purchaseOrderRepository.save(order));
  }

  @Transactional
  public PurchaseOrderResponse updateOrder(Long storeId, Long orderId, PurchaseOrderRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PurchaseOrder order = findOrderInStore(orderId, store);
    order.update(request.quantity(), request.orderedDate(), request.memo());
    return PurchaseOrderResponse.from(order);
  }

  // 입고 처리 (리드타임 계산의 근거)
  @Transactional
  public PurchaseOrderResponse receive(Long storeId, Long orderId, ReceiveRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PurchaseOrder order = findOrderInStore(orderId, store);
    order.markReceived(request.receivedDate());
    return PurchaseOrderResponse.from(order);
  }

  // 입고 취소
  @Transactional
  public PurchaseOrderResponse cancelReceive(Long storeId, Long orderId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PurchaseOrder order = findOrderInStore(orderId, store);
    order.markOrdered();
    return PurchaseOrderResponse.from(order);
  }

  @Transactional
  public void deleteOrder(Long storeId, Long orderId, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    PurchaseOrder order = findOrderInStore(orderId, store);
    purchaseOrderRepository.delete(order);
  }

  private PurchaseOrder findOrderInStore(Long orderId, Store store) {
    return purchaseOrderRepository.findByIdAndStore(orderId, store)
        .orElseThrow(() -> new CustomException(ErrorCode.PURCHASE_ORDER_NOT_FOUND));
  }
}
