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
  // 판매 가능 상품 전체 조회 - 최신 등록순
  List<Item> findByAvailableTrueOrderByRegisteredAtDesc();

  // 판매 가능 상품 전체 조회 - 판매량순
  List<Item> findByAvailableTrueOrderBySalesCountDesc();

  // 상품 상세 조회
  Optional<Item> findByIdAndAvailableTrue(Long id);

  // 판매량 증가
  @Modifying
  @Query("UPDATE Item i SET i.salesCount = i.salesCount + 1 WHERE i.id = :id")
  void incrementSalesCount(@Param("id") Long id);

  // 상품 삭제 (소프트 삭제)
  @Modifying
  @Query("UPDATE Item i SET i.available = false WHERE i.id = :id AND i.seller = :seller")
  int softDeleteByIdAndSeller(@Param("id") Long id, @Param("seller") Long seller);
}
