package com.work_manager.management.domain.community.service;

import com.work_manager.management.domain.community.dto.FeedItemResponse;
import com.work_manager.management.domain.community.dto.FeedWriteRequest;
import com.work_manager.management.domain.community.entity.FeedItem;
import com.work_manager.management.domain.community.entity.FeedType;
import com.work_manager.management.domain.community.entity.PushScope;
import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.push.PushNotificationService;
import com.work_manager.management.domain.community.repository.FeedItemRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FeedService {

  private final FeedItemRepository feedItemRepository;
  private final StoreService storeService;
  private final PushNotificationService pushNotificationService;

  // 매장 피드 조회 (멤버). 커서(beforeId) 기반 최신순, 무한 스크롤
  public List<FeedItemResponse> getFeed(Long storeId, Long beforeId, int size, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    Pageable pageable = PageRequest.of(0, size);
    List<FeedItem> items = (beforeId != null)
        ? feedItemRepository.findByStoreAndIdLessThanOrderByIdDesc(store, beforeId, pageable)
        : feedItemRepository.findByStoreOrderByIdDesc(store, pageable);
    return items.stream().map(FeedItemResponse::from).toList();
  }

  // 공지 작성 (멤버 누구나 - 사장·근무자 모두)
  @Transactional
  public FeedItemResponse writeNotice(Long storeId, FeedWriteRequest request, User user) {
    return write(storeId, FeedType.NOTICE, request, user);
  }

  // 채팅 작성 (멤버 누구나)
  @Transactional
  public FeedItemResponse writeChat(Long storeId, FeedWriteRequest request, User user) {
    return write(storeId, FeedType.CHAT, request, user);
  }

  private FeedItemResponse write(Long storeId, FeedType type, FeedWriteRequest request, User user) {
    Store store = storeService.findAccessibleStore(storeId, user);
    FeedItem item = FeedItem.builder()
        .store(store)
        .author(user)
        .type(type)
        .content(request.content())
        .build();
    FeedItem saved = feedItemRepository.save(item);

    // 공지=전체 멤버, 채팅=작성자 제외 다른 멤버에게 푸시
    PushScope scope = (type == FeedType.NOTICE) ? PushScope.ALL_MEMBERS : PushScope.OTHER_MEMBERS;
    pushNotificationService.notifyStore(store, scope, user, store.getName(), request.content());

    return FeedItemResponse.from(saved);
  }

  // 시스템 이벤트 기록 (스프링 이벤트 리스너 등 내부 호출용)
  // relatedUser는 이벤트 관련 유저 (없으면 null)
  @Transactional
  public void recordSystemEvent(Store store, User relatedUser, SystemEventType eventType, String content) {
    FeedItem item = FeedItem.builder()
        .store(store)
        .author(relatedUser)
        .type(FeedType.SYSTEM)
        .systemEventType(eventType)
        .content(content)
        .build();
    feedItemRepository.save(item);

    // 이벤트별 기본 푸시 정책 적용 (예: 출퇴근=NONE, 발주=OWNER_ONLY)
    // 추후 매장/개인 설정으로 defaultPushScope를 오버라이드할 수 있음
    pushNotificationService.notifyStore(
        store, eventType.getDefaultPushScope(), relatedUser, store.getName(), content);
  }
}
