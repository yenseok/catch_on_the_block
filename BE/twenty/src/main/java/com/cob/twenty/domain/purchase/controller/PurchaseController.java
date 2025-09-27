package com.cob.twenty.domain.purchase.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.purchase.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.purchase.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.purchase.service.PurchaseService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.method.P;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/market/purchases")
@Slf4j
public class PurchaseController {

  private final PurchaseService purchaseService;

  // 구매 요청 (자동 결제 포함)
  @PostMapping("/{itemId}")
  public ResponseEntity<ApiResponse<PurchaseCreateResponse>> createPurchase(@PathVariable Long itemId, HttpSession session) {
    Long buyerId = (Long) session.getAttribute("userId");
    if (buyerId == null) {
      return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.error("로그인이 필요합니다."));
    }

    try {
      PurchaseCreateResponse response = purchaseService.createPurchase(itemId, buyerId);
      return ResponseEntity.ok(ApiResponse.success("구매가 완료되었습니다", response));
    } catch (Exception e) {
      log.error("구매 실패: {}", e.getMessage(), e);
      return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
    }
  }

  // 내 구매 내역 조회(인벤토리)
  @GetMapping("/buyer")
  public ResponseEntity<ApiResponse<List<Purchase>>> getPurchasesByBuyer(HttpSession session) {
    try {
      Long buyerId = (Long) session.getAttribute("userId");
      if (buyerId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiResponse.error("로그인이 필요합니다."));
      }

      List<Purchase> purchases = purchaseService.getPurchasesByBuyer(buyerId);
      return ResponseEntity.ok(ApiResponse.success("구매 내역을 조회했습니다", purchases));
    } catch (Exception e) {
      log.error("구매 내역 조회 실패: {}", e.getMessage(), e);
      return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
    }
  }


}
