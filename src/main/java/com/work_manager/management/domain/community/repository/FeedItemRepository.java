package com.work_manager.management.domain.community.repository;

import com.work_manager.management.domain.community.entity.FeedItem;
import com.work_manager.management.domain.store.entity.Store;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeedItemRepository extends JpaRepository<FeedItem, Long> {

    // 최신순 페이지 (카톡처럼 최신부터). Pageable로 size 제한
    List<FeedItem> findByStoreOrderByIdDesc(Store store, Pageable pageable);

    // 커서 기반 - beforeId보다 이전(과거) 항목을 최신순으로 (무한 스크롤)
    List<FeedItem> findByStoreAndIdLessThanOrderByIdDesc(Store store, Long beforeId, Pageable pageable);
}
