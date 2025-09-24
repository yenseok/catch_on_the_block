package com.cob.twenty.domain.market.repository;

import com.cob.twenty.domain.market.entity.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {

  boolean existsById(Long id);

  // 판매 가능한 아이템 조회 (등록일 기준)
  List<Item> findAllByAvailableTrueOrderByRegisteredAtDesc();

  // 판매 가능한 아이템 조회 (판매량 기준)
  List<Item> findAllByAvailableTrueOrderBySalesCountDesc();

  // 판매 가능한 특정 아이템 조회
  Optional<Item> findByIdAndAvailableTrue(Long itemId);

  // 소프트 삭제 (판매자만 가능)
  @Modifying
  @Query("UPDATE Item i SET i.available = false, i.updatedAt = CURRENT_TIMESTAMP WHERE i.id = :itemId AND i.sellerId = :sellerId")
  int softDeleteByIdAndSeller(@Param("itemId") Long itemId, @Param("sellerId") Long sellerId);

  @Modifying
  @Query("UPDATE Item i SET i.available = :available, i.updatedAt = CURRENT_TIMESTAMP WHERE i.id = :itemId")
  void updateAvailable(@Param("itemId") Long itemId,
                       @Param("available") Boolean available);

  @Modifying
  @Query("UPDATE Item i SET i.salesCount = i.salesCount + 1, i.updatedAt = CURRENT_TIMESTAMP WHERE i.id = :itemId")
  void incrementSalesCount(@Param("itemId") Long itemId);
}
