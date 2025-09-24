package com.cob.twenty.domain.purchase.repository;

import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.purchase.entity.PurchaseState;
import
  org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

  List<Purchase> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

  List<Purchase> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

  Optional<Purchase> findByBuyerIdAndItemId(Long buyerId, Long itemId);

  boolean existsByBuyerIdAndItemId(Long buyerId, Long itemId);

}
