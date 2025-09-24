package com.cob.twenty.domain.blockchain.service;

import
  com.cob.twenty.domain.blockchain.dto.BlockchainTransaction;
import com.cob.twenty.domain.market.entity.Purchase;
import com.cob.twenty.domain.market.entity.PurchaseState;
import
  com.cob.twenty.domain.market.repository.PurchaseRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import
  org.springframework.transaction.annotation.Transactional;

import java.math.BigInteger;

@Service
@RequiredArgsConstructor
@Slf4j
public class BlockchainSyncService {

  private final TokenService tokenService;
  private final EscrowService escrowService;
  private final PurchaseRepository purchaseRepository;
  private final UserRepository userRepository;

  /**
   * 구매 정보를 블록체인과 동기화
   */
  @Transactional
  public Purchase syncPurchaseWithBlockchain(Long
                                               purchaseId) throws Exception {
    Purchase purchase =
      purchaseRepository.findById(purchaseId)
        .orElseThrow(() -> new
          IllegalArgumentException("존재하지 않는 구매 정보입니다"));

    // 블록체인에서 거래 상태 조회
    BlockchainTransaction blockchainTx =
      escrowService.getTransaction(

        BigInteger.valueOf(purchase.getBlockchainTransactionId())
      );

    // 상태 동기화
    if
    (!purchase.getStatus().equals(blockchainTx.getStatus())) {
      purchase.updateStatus(blockchainTx.getStatus());
      purchaseRepository.save(purchase);

      log.info("구매 상태 동기화: purchaseId={}, 이전={}, 현재={}", purchaseId, purchase.getStatus(), blockchainTx.getStatus());
    }

    return purchase;
  }

  /**
   * 사용자 잔액을 블록체인과 동기화
   */
  @Transactional
  public User syncUserBalanceWithBlockchain(Long userId)
    throws Exception {
    User user = userRepository.findById(userId)
      .orElseThrow(() -> new
        IllegalArgumentException("존재하지 않는 사용자입니다"));

    if (user.getWalletAddress() == null) {
      throw new IllegalArgumentException("사용자의 지갑 주소가 설정되지 않았습니다");
    }

    // 블록체인에서 실제 잔액 조회
    BigInteger actualBalance =
      tokenService.getBalance(user.getWalletAddress());

    // 잔액 동기화
    if (!user.getTokenBalance().equals(actualBalance)) {
      BigInteger previousBalance =
        user.getTokenBalance();
      user.updateTokenBalance(actualBalance);
      userRepository.save(user);

      log.info("사용자 잔액 동기화: userId={}, 이전={}, 현재={}", userId, previousBalance, actualBalance);
    }

    return user;
  }

  /**
   * 모든 활성 구매의 상태를 블록체인과 동기화
   */
  @Transactional
  public void syncAllActivePurchases() {
    // 완료되지 않은 모든 구매 조회
    purchaseRepository.findAll().stream()
      .filter(purchase ->
        purchase.getStatus().canProgress())
      .forEach(purchase -> {
        try {

          syncPurchaseWithBlockchain(purchase.getId());
        } catch (Exception e) {
          log.error("구매 동기화 실패: purchaseId={}", purchase.getId(), e);
        }
      });
  }
}
