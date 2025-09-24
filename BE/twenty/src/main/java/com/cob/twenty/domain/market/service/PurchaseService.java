package com.cob.twenty.domain.market.service;


import com.cob.twenty.domain.market.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.market.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.market.entity.Purchase;

import java.util.List;

public interface PurchaseService {
  // 구매 요청 처리
  PurchaseCreateResponse createPurchase(PurchaseCreateRequest request);

  // 구매자별 구매 내역 조회 (인벤토리)
  List<Purchase> getPurchasesByBuyer(Long buyerId);

  // 판매자별 판매 내역 조회
  List<Purchase> getSalesBySeller(Long sellerId);

  // 구매 정보 상세 조회
  Purchase getPurchaseById(Long purchaseId);

  // 구매 상태 업데이트 (블록체인 동기화)
  Purchase updatePurchaseStatus(Long purchaseId);

}
