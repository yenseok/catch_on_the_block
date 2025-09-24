package com.cob.twenty.domain.market.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.market.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.market.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.market.entity.Purchase;
import com.cob.twenty.domain.market.service.PurchaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/market/purchases")
@Slf4j
public class PurchaseController {

  private final PurchaseService purchaseService;

  // 구매 요청 (자동 결제 포함)
  @PostMapping
  public ResponseEntity<ApiResponse<PurchaseCreateResponse>> createPurchase(@Valid @RequestBody PurchaseCreateRequest request) {
    log.info("구매 요청: 구매자={}, 아이템={}", request.getBuyerId(), request.getItemId());

    PurchaseCreateResponse response = purchaseService.createPurchase(request);

    if (response.isSuccess()) {
      return ResponseEntity.ok(ApiResponse.success("구매가 완료되었습니다", response));
    } else {
      return ResponseEntity.badRequest().body(ApiResponse.error(response.getMessage()));
    }
  }

  // 구매자별 구매 내역 (인벤토리)
  @GetMapping("/buyer/{buyerId}")
  public ResponseEntity<ApiResponse<List<Purchase>>>
  getPurchasesByBuyer(
    @PathVariable Long buyerId) {

    List<Purchase> purchases =
      purchaseService.getPurchasesByBuyer(buyerId);
    return ResponseEntity.ok(ApiResponse.success("구매 내역을 조회했습니다", purchases));
  }

  @GetMapping("/seller/{sellerId}")
  public ResponseEntity<ApiResponse<List<Purchase>>>
  getSalesBySeller(
    @PathVariable Long sellerId) {

    List<Purchase> sales =
      purchaseService.getSalesBySeller(sellerId);
    return ResponseEntity.ok(ApiResponse.success("판매 내역을 조회했습니다", sales));
  }

  // 구매 정보 상세 조회
  @GetMapping("/{purchaseId}")
  public ResponseEntity<ApiResponse<Purchase>> getPurchaseById(
    @PathVariable Long purchaseId) {

    Purchase purchase =
      purchaseService.getPurchaseById(purchaseId);
    return ResponseEntity.ok(ApiResponse.success("구매 정보를 조회했습니다", purchase));
  }

  // 구매 진행 상태 블록체인과 동기화
  @PutMapping("/{purchaseId}/sync")
  public ResponseEntity<ApiResponse<Purchase>> syncPurchaseStatus(
    @PathVariable Long purchaseId) {

    Purchase purchase =
      purchaseService.updatePurchaseStatus(purchaseId);
    return ResponseEntity.ok(ApiResponse.success("구매 상태가 동기화되었습니다", purchase));
  }

}
