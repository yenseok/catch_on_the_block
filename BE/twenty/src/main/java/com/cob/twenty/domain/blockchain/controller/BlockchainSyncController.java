package com.cob.twenty.domain.blockchain.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.blockchain.service.BlockchainSyncService;
import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/blockchain/sync")
public class BlockchainSyncController {

  private final BlockchainSyncService syncService;

  /**
   * 구매 정보 동기화
   * PUT /api/blockchain/sync/purchase/{purchaseId}
   */
  @PutMapping("/purchase/{purchaseId}")
  public ResponseEntity<ApiResponse<Purchase>>
  syncPurchase(@PathVariable Long purchaseId) {
    try {
      Purchase purchase =
        syncService.syncPurchaseWithBlockchain(purchaseId);
      return
        ResponseEntity.ok(ApiResponse.success("구매 정보가 동기화되었습니다", purchase));
    } catch (Exception e) {
      return
        ResponseEntity.badRequest().body(ApiResponse.error("동기화 실패: " + e.getMessage()));
    }
  }

  /**
   * 사용자 잔액 동기화
   * PUT /api/blockchain/sync/user/{userId}/balance
   */
  @PutMapping("/user/{userId}/balance")
  public ResponseEntity<ApiResponse<User>>
  syncUserBalance(@PathVariable Long userId) {
    try {
      User user =
        syncService.syncUserBalanceWithBlockchain(userId);
      return
        ResponseEntity.ok(ApiResponse.success("사용자 잔액이 동기화되었습니다", user));
    } catch (Exception e) {
      return
        ResponseEntity.badRequest().body(ApiResponse.error("동기화 실패: " + e.getMessage()));
    }
  }

  /**
   * 모든 활성 구매 동기화
   * PUT /api/blockchain/sync/purchases/all
   */
  @PutMapping("/purchases/all")
  public ResponseEntity<ApiResponse<String>>
  syncAllActivePurchases() {
    try {
      syncService.syncAllActivePurchases();
      return
        ResponseEntity.ok(ApiResponse.success("모든 활성 구매가 동기화되었습니다", "완료"));
    } catch (Exception e) {
      return
        ResponseEntity.badRequest().body(ApiResponse.error("동기화 실패: " + e.getMessage()));
    }
  }
}
