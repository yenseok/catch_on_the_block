package com.cob.twenty.domain.purchase.repository;

import com.cob.twenty.domain.purchase.entity.Purchase;
import
  org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

  List<Purchase> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

  List<Purchase> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

  Optional<Purchase> findByBuyerIdAndItemId(Long buyerId, Long itemId);

  boolean existsByBuyerIdAndItemId(Long buyerId, Long itemId);

  // 에스크로 상태 조회용 메서드들
  long countByCompletedAtIsNull();  // 대기 중인 거래 수

  long countByCompletedAtIsNotNull();  // 완료된 거래 수

}
