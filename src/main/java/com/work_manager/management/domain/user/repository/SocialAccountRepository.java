package com.work_manager.management.domain.user.repository;

import com.work_manager.management.domain.user.entity.SocialAccount;
import com.work_manager.management.domain.user.entity.SocialProvider;
import com.work_manager.management.domain.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SocialAccountRepository extends JpaRepository<SocialAccount, Long> {
    Optional<SocialAccount> findByProviderAndProviderUserId(SocialProvider provider, String providerUserId);
    List<SocialAccount> findAllByUser(User user);
    void deleteAllByUser(User user);
}
