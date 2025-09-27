package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.item.entity.Item;

import java.util.List;

public interface ItemService {
  // 상품 등록
  Item registerItem(Item item);

  // 상품 전체 조회 (필터링 적용)
  // @param sortBy "latest" 또는 "sales"
  List<Item> getAllItems(String sortBy);

  // 상품 상세 조회
  Item getItemById(Long itemId);

  // 판매자 이름 조회
  String getSellernName(Long sellerId);

  // 상품 삭제
  boolean deleteItem(Long itemId, Long sellerId);

  // 판매량 증가 (구매 시 호출)
  void incrementSalesCount(Long itemId);

  // 상품 활성화/비활성화 상태 변경 (판매자만)
  boolean updateItemAvailability(Long itemId, Long sellerId, Boolean available);
}
