package com.cob.twenty.domain.purchase.service;

import com.cob.twenty.domain.purchase.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.purchase.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.purchase.entity.PurchaseState;
import com.cob.twenty.domain.item.repository.ItemRepository;
import com.cob.twenty.domain.purchase.repository.PurchaseRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigInteger;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseServiceImpl implements PurchaseService {

  private final PurchaseRepository purchaseRepository;
  private final ItemRepository itemRepository;
  private final UserRepository userRepository;

  @Override
  @Transactional
  public PurchaseCreateResponse createPurchase(PurchaseCreateRequest request) {
    try {
      // 1. 기본 검증
      validatePurchaseRequest(request);

      // 2. 아이템 조회
      Item item = itemRepository.findById(request.getItemId())
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 아이템입니다"));

      // 3. 구매자 조회
      User buyer = userRepository.findById(request.getBuyerId())
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 구매자입니다"));

      // 4. 아이템 구매 가능 여부 확인
      if (!item.getAvailable()) {
        throw new IllegalArgumentException("판매 완료된 아이템입니다");
      }

      // 5. 중복 구매 확인
      if (purchaseRepository.existsByBuyerIdAndItemId(buyer.getId(), item.getId())) {
        throw new IllegalArgumentException("이미 구매한 아이템입니다");
      }

      // 6. 잔액 확인
      if (buyer.getTokenBalance().compareTo(item.getPrice()) < 0) {
        throw new IllegalArgumentException("잔액이 부족합니다");
      }

      // 7. Purchase 저장
      Purchase purchase = Purchase.builder()
        .itemId(item.getId())
        .buyerId(buyer.getId())
        .buyerAddress(buyer.getWalletAddress())
        .sellerId(item.getSellerId())
        .price(item.getPrice())
        .status(PurchaseState.PURCHASED)
        .build();

      purchaseRepository.save(purchase);

      // 8. 아이템 상태 업데이트
      item.updateAvailability(false);
      item.incrementSalesCount();
      itemRepository.save(item);

      // 9. 사용자 잔액 업데이트
      updateUserBalances(buyer, item.getSellerId(), item.getPrice());

      return PurchaseCreateResponse.fromEntity(purchase, item.getName(), item.getPrice());

    } catch (Exception e) {
      log.error("구매 실패: {}", e.getMessage(), e);
      return PurchaseCreateResponse.error("구매 실패: " + e.getMessage());
    }
  }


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
    return purchaseRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId);
  }

  @Override
  public Purchase getPurchaseById(Long purchaseId) {
    return purchaseRepository.findById(purchaseId)
      .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 구매 정보입니다"));
  }

  @Override
  @Transactional
  public Purchase updatePurchaseStatus(Long purchaseId) {
    Purchase purchase = getPurchaseById(purchaseId);
    // 간단하게 완료 상태로 변경
    purchase.updateStatus(PurchaseState.COMPLETED);
    return purchaseRepository.save(purchase);
  }
}