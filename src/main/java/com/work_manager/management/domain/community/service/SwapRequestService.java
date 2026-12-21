package com.work_manager.management.domain.community.service;

import com.work_manager.management.domain.community.dto.SwapRequestCreate;
import com.work_manager.management.domain.community.dto.SwapRequestResponse;
import com.work_manager.management.domain.community.entity.ShiftSwapRequest;
import com.work_manager.management.domain.community.entity.SwapStatus;
import com.work_manager.management.domain.community.entity.SystemEventType;
import com.work_manager.management.domain.community.push.PushNotificationService;
import com.work_manager.management.domain.community.repository.ShiftSwapRequestRepository;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.employee.service.EmployeeService;
import com.work_manager.management.domain.shift.entity.Shift;
import com.work_manager.management.domain.shift.service.ShiftFeed;
import com.work_manager.management.domain.shift.service.ShiftService;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.store.service.StoreService;
import com.work_manager.management.domain.user.entity.User;
import com.work_manager.management.global.exception.CustomException;
import com.work_manager.management.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// 대타 쪽지. 근무자 간 대타 요청/수락/거절. 수락 시 근무의 근무자를 바꾼다
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SwapRequestService {

    private final ShiftSwapRequestRepository swapRepository;
    private final StoreService storeService;
    private final EmployeeService employeeService;
    private final EmployeeRepository employeeRepository;
    private final ShiftService shiftService;
    private final FeedService feedService;
    private final PushNotificationService pushNotificationService;

    public List<SwapRequestResponse> getMyRequests(Long storeId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        Employee me = myProfile(store, user);
        return swapRepository.findMine(store, me).stream()
                .map(SwapRequestResponse::from)
                .toList();
    }

    // 대타 요청 생성 (요청자 = 로그인 근무자)
    @Transactional
    public SwapRequestResponse create(Long storeId, SwapRequestCreate request, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        Employee requester = myProfile(store, user);
        Employee target = employeeService.findEmployeeInStore(request.targetEmployeeId(), store);
        if (target.getId().equals(requester.getId())) {
            throw new CustomException(ErrorCode.INVALID_SWAP_SHIFT);
        }
        // 넘길 근무는 내 근무여야 함
        Shift shift = shiftService.findInStore(request.shiftId(), store);
        requireOwnedBy(shift, requester);

        ShiftSwapRequest swap = ShiftSwapRequest.builder()
                .store(store)
                .requester(requester)
                .target(target)
                .shift(shift)
                .message(request.message())
                .build();
        ShiftSwapRequest saved = swapRepository.save(swap);

        // 대상자에게 요청 도착 푸시
        if (target.getLinkedUser() != null) {
            pushNotificationService.notifyUser(target.getLinkedUser(),
                    store.getName(), requester.getName() + "님이 대타를 요청했어요");
        }
        return SwapRequestResponse.from(saved);
    }

    // 수락 (대상자만) → 근무자 교체 + 요청자 알림
    @Transactional
    public SwapRequestResponse accept(Long storeId, Long swapId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        ShiftSwapRequest swap = findInStore(swapId, store);
        Employee me = myProfile(store, user);
        validateTargetPending(swap, me);

        // 요청 이후 근무가 바뀌었으면(이미 다른 사람에게 넘어감 등) 수락할 수 없음
        requireOwnedBy(swap.getShift(), swap.getRequester());

        swap.accept();
        // 요청자의 근무를 대상자에게
        swap.getShift().changeEmployee(swap.getTarget());

        // 피드 기록 + 요청자에게 직접 푸시
        //  "12/3(수) 오전 09:00~14:00 근무: 김알바님 대신 이알바님이 일해요"
        Shift s = swap.getShift();
        String content = ShiftFeed.whenOf(s) + " " + ShiftFeed.workOf(s) + ": "
                + swap.getRequester().getName() + "님 대신 " + me.getName() + "님이 일해요";
        feedService.recordSystemEvent(store, me.getLinkedUser(), SystemEventType.SWAP_ACCEPTED, content);
        notifyRequester(swap, me.getName() + "님이 대타를 수락했어요");

        return SwapRequestResponse.from(swap);
    }

    // 거절 (대상자만)
    @Transactional
    public SwapRequestResponse reject(Long storeId, Long swapId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        ShiftSwapRequest swap = findInStore(swapId, store);
        Employee me = myProfile(store, user);
        validateTargetPending(swap, me);

        swap.reject();
        notifyRequester(swap, me.getName() + "님이 대타를 거절했어요");
        return SwapRequestResponse.from(swap);
    }

    // 철회 (요청자만, 응답 대기 중일 때만) → 요청을 삭제한다
    //  수락된 요청은 지워도 근무가 원래대로 돌아가지 않으므로 철회 대상이 아님
    @Transactional
    public void withdraw(Long storeId, Long swapId, User user) {
        Store store = storeService.findAccessibleStore(storeId, user);
        ShiftSwapRequest swap = findInStore(swapId, store);
        Employee me = myProfile(store, user);
        if (!swap.getRequester().getId().equals(me.getId())) {
            throw new CustomException(ErrorCode.NOT_SWAP_REQUESTER);
        }
        if (swap.getStatus() != SwapStatus.PENDING) {
            throw new CustomException(ErrorCode.INVALID_SWAP_STATE);
        }
        swapRepository.delete(swap);
    }

    // 근무가 그 사람의 것이고 휴무가 아니어야 함
    private void requireOwnedBy(Shift shift, Employee employee) {
        if (!shift.getEmployee().getId().equals(employee.getId()) || shift.isOff()) {
            throw new CustomException(ErrorCode.INVALID_SWAP_SHIFT);
        }
    }

    private void validateTargetPending(ShiftSwapRequest swap, Employee me) {
        if (!swap.getTarget().getId().equals(me.getId())) {
            throw new CustomException(ErrorCode.NOT_SWAP_TARGET);
        }
        if (swap.getStatus() != SwapStatus.PENDING) {
            throw new CustomException(ErrorCode.INVALID_SWAP_STATE);
        }
    }

    private void notifyRequester(ShiftSwapRequest swap, String body) {
        if (swap.getRequester().getLinkedUser() != null) {
            pushNotificationService.notifyUser(
                    swap.getRequester().getLinkedUser(), swap.getStore().getName(), body);
        }
    }

    private ShiftSwapRequest findInStore(Long swapId, Store store) {
        return swapRepository.findByIdAndStore(swapId, store)
                .orElseThrow(() -> new CustomException(ErrorCode.SWAP_REQUEST_NOT_FOUND));
    }

    // 로그인 유저의 이 매장 근무자 프로필 (없으면 대타 요청 불가)
    private Employee myProfile(Store store, User user) {
        return employeeRepository.findMemberProfile(store, user)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_STORE_MEMBER));
    }
}
