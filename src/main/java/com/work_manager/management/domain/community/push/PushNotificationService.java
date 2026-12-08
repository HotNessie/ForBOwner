package com.work_manager.management.domain.community.push;

import com.work_manager.management.domain.community.entity.DeviceToken;
import com.work_manager.management.domain.community.entity.PushScope;
import com.work_manager.management.domain.community.repository.DeviceTokenRepository;
import com.work_manager.management.domain.employee.entity.Employee;
import com.work_manager.management.domain.employee.entity.LinkStatus;
import com.work_manager.management.domain.employee.repository.EmployeeRepository;
import com.work_manager.management.domain.store.entity.Store;
import com.work_manager.management.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

// PushScope로 대상 유저를 결정하고, 그들의 디바이스 토큰으로 푸시를 발송한다
// "누구에게"(scope→대상)는 여기서, "어떻게 보낼지"는 PushSender가 담당
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PushNotificationService {

    private final EmployeeRepository employeeRepository;
    private final DeviceTokenRepository deviceTokenRepository;
    private final PushSender pushSender;

    // 매장의 특정 범위(scope)에 푸시. excludeUser는 OTHER_MEMBERS에서 제외할 당사자(보통 작성자)
    public void notifyStore(Store store, PushScope scope, User excludeUser, String title, String body) {
        List<User> targets = resolveTargets(store, scope, excludeUser);
        if (targets.isEmpty()) {
            return;
        }
        List<DeviceToken> tokens = deviceTokenRepository.findAllByUserIn(targets);
        pushSender.send(tokens, title, body);
    }

    // 특정 유저 1명에게 직접 푸시 (교대 쪽지 등 TARGET_ONLY)
    public void notifyUser(User target, String title, String body) {
        List<DeviceToken> tokens = deviceTokenRepository.findAllByUserIn(List.of(target));
        pushSender.send(tokens, title, body);
    }

    private List<User> resolveTargets(Store store, PushScope scope, User excludeUser) {
        return switch (scope) {
            case NONE, TARGET_ONLY -> List.of(); // TARGET_ONLY는 notifyUser로 별도 처리
            case OWNER_ONLY -> List.of(store.getOwner());
            case ALL_MEMBERS -> members(store);
            case OTHER_MEMBERS -> members(store).stream()
                    .filter(u -> excludeUser == null || !u.getId().equals(excludeUser.getId()))
                    .toList();
        };
    }

    // 매장 멤버 = 사장 + LINKED 근무자들
    private List<User> members(Store store) {
        List<User> list = new ArrayList<>();
        list.add(store.getOwner());
        for (Employee e : employeeRepository.findAllByStoreAndLinkStatus(store, LinkStatus.LINKED)) {
            if (e.getLinkedUser() != null) {
                list.add(e.getLinkedUser());
            }
        }
        return list;
    }
}
