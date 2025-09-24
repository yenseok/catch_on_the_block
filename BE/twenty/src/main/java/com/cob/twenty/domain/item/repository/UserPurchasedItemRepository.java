package com.cob.twenty.domain.item.repository;

import com.cob.twenty.domain.item.entity.UserPurchasedItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserPurchasedItemRepository extends JpaRepository<UserPurchasedItem, Long> {
  // 사용자의 구매 목록 조회 (최신순)
  List<UserPurchasedItem> findByUserIdOrderByPurchasedAtDesc(Long userId);

  // 특정 사용자가 특정 아이템을 구매했는지 확인
  boolean existsByUserIdAndItemId(Long userId, Long itemId);

  // 특정 사용자가 구매한 특정 아이템 조회
  Optional<UserPurchasedItem> findByUserIdAndItemId(Long userId, Long itemId);

}
