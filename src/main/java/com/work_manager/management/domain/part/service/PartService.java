package com.work_manager.management.domain.part.service;

import com.work_manager.management.domain.part.dto.PartRequest;
import com.work_manager.management.domain.part.dto.PartResponse;
import com.work_manager.management.domain.part.entity.Part;
import com.work_manager.management.domain.part.repository.PartRepository;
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
public class PartService {

    private final PartRepository partRepository;
    private final StoreService storeService;

    // 매장의 파트 목록 (표시 순서 → 시작 시간 순). 근무자도 근무 추가 시 시간 프리셋으로 사용
    public List<PartResponse> getParts(Long storeId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        return partRepository.findAllByStoreOrderByDisplayOrderAscStartTimeAsc(store).stream()
                .map(PartResponse::from)
                .toList();
    }

    @Transactional
    public PartResponse createPart(Long storeId, PartRequest request, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Part part = Part.builder()
                .store(store)
                .name(request.name())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .displayOrder(request.displayOrder() != null ? request.displayOrder() : 0)
                .build();
        return PartResponse.from(partRepository.save(part));
    }

    @Transactional
    public PartResponse updatePart(Long storeId, Long partId, PartRequest request, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Part part = findPartInStore(partId, store);
        part.update(request.name(), request.startTime(), request.endTime(),
                request.displayOrder() != null ? request.displayOrder() : 0);
        return PartResponse.from(part);
    }

    @Transactional
    public void deletePart(Long storeId, Long partId, User owner) {
        Store store = storeService.findOwnedStore(storeId, owner);
        Part part = findPartInStore(partId, store);
        // 근무는 시간을 복사해 두므로 파트를 지워도 근무의 파트 표시만 비워진다 (DB on delete set null)
        partRepository.delete(part);
    }

    // 다른 도메인(근무)에서 파트 소유권 검증에 재사용
    public Part findPartInStore(Long partId, Store store) {
        return partRepository.findByIdAndStore(partId, store)
                .orElseThrow(() -> new CustomException(ErrorCode.PART_NOT_FOUND));
    }
}
