package com.cob.twenty.domain.purchase.service;

import com.cob.twenty.domain.marketInventory.entity.MarketInventory;
import com.cob.twenty.domain.marketInventory.repository.MarketInventoryRepository;
import com.cob.twenty.domain.purchase.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.purchase.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.item.repository.ItemRepository;
import com.cob.twenty.domain.purchase.repository.PurchaseRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import com.cob.twenty.domain.blockchain.service.EscrowService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigInteger;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseServiceImpl implements PurchaseService {

  private final PurchaseRepository purchaseRepository;
  private final ItemRepository itemRepository;
  private final UserRepository userRepository;
  private final MarketInventoryRepository marketInventoryRepository;
  private final EscrowService escrowService;

  @Override
  @Transactional
  public PurchaseCreateResponse createPurchase(PurchaseCreateRequest request) {
    // 1. 기본 검증
    validatePurchaseRequest(request);

    // 2. 블록체인 기반 에스크로 거래 생성
    // 이 과정에서 구매자 잔액 확인/차감, Purchase 엔티티 생성, 아이템 상태 변경이 모두 처리됨
    Long purchaseId = escrowService.createPurchaseTransaction(request.getItemId(), request.getBuyerId());

    // 3. 생성된 Purchase 조회
    Purchase purchase = purchaseRepository.findById(purchaseId)
        .orElseThrow(() -> new IllegalArgumentException("구매 생성에 실패했습니다"));

    // 4. 아이템 정보 조회
    Item item = itemRepository.findById(request.getItemId())
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 아이템입니다"));

    log.info("Purchase created successfully with blockchain integration: purchaseId={}, itemId={}, buyerId={}",
        purchaseId, request.getItemId(), request.getBuyerId());

    return PurchaseCreateResponse.toDto(purchase, item.getName(), item.getPrice());
  }

  // 아이템 및 구매자가 존재하는지 검증
  private void validatePurchaseRequest(PurchaseCreateRequest request) {
    if (request.getItemId() == null) {
      throw new IllegalArgumentException("아이템 ID는 필수입니다");
    }
    if (request.getBuyerId() == null) {
      throw new IllegalArgumentException("구매자 ID는 필수입니다");
    }
  }

  @Transactional
  private void updateUserBalances(User buyer, Long sellerId, BigInteger price) {
    // 구매자 잔액 차감
    BigInteger newBuyerBalance = buyer.getTokenBalance().subtract(price);
    buyer.updateTokenBalance(newBuyerBalance);
    userRepository.save(buyer);

    // 판매자 잔액 증가
    User seller = userRepository.findById(sellerId).orElseThrow();
    BigInteger newSellerBalance = seller.getTokenBalance().add(price);
    seller.updateTokenBalance(newSellerBalance);
    userRepository.save(seller);
  }

  @Override
  public List<Purchase> getPurchasesByBuyer(Long buyerId) {
    // buyerId 존재 여부 검증
    if (!userRepository.existsById(buyerId)) {
      throw new IllegalArgumentException("존재하지 않는 buyId입니다");
    }
    return purchaseRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId);
  }

  @Override
  public Purchase getPurchaseById(Long purchaseId) {
    return purchaseRepository.findById(purchaseId)
      .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 구매 정보입니다"));
  }

}
