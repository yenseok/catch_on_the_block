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

  Optional<Purchase> findByBlockchainTransactionId(Long blockchainTransactionId);

  @Modifying
  @Query("UPDATE Purchase p SET p.status = :status, p.updatedAt = CURRENT_TIMESTAMP WHERE p.blockchainTransactionId = :transactionId")
  void updateStatusByBlockchainTransactionId(@Param("trans actionId") Long transactionId, @Param("status")
                                               PurchaseState status);

  @Modifying
  @Query("UPDATE Purchase p SET p.completionTxHash =:txHash, p.updatedAt = CURRENT_TIMESTAMP WHERE p.blockchainTransactionId = :transactionId")
  void updateCompletionTxHash(@Param("transactionId") Long
                                transactionId, @Param("txHash") String txHash);
}
