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

  @Override
  @Transactional
  public PurchaseCreateResponse createPurchase(Long itemId, Long buyerId) {
    // 1. 아이템 및 구매자가 존재하는지 기본 검증
    validatePurchaseRequest(itemId, buyerId);

    // 2. 아이템 정보 조회
    Item item = itemRepository.findById(itemId)
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 아이템입니다"));

    if (!item.getAvailable()) {
      throw new IllegalArgumentException("구매할 수 없는 상품입니다");
    }

    if (item.getSellerId().equals(buyerId)) {
      throw new IllegalArgumentException("자신의 상품은 구매할 수 없습니다");
    }

    // 3. Purchase 엔티티 생성 및 저장
    Purchase purchase = Purchase.builder()
        .itemId(itemId)
        .buyerId(buyerId)
        .sellerId(item.getSellerId())
        .price(item.getPrice())
        .build();

    purchase = purchaseRepository.save(purchase);

    // 4. 아이템 판매 횟수 증가
    item.incrementSalesCount();
    itemRepository.save(item);

    // 5. 마켓 인벤토리에 구매 아이템 추가
    MarketInventory marketInventory = MarketInventory.builder()
        .userId(buyerId)
        .itemId(itemId)
        .purchaseId(purchase.getId())
        .purchasedAt(LocalDateTime.now())
        .build();
    marketInventoryRepository.save(marketInventory);

    log.info("Purchase created successfully: purchaseId={}, itemId={}, buyerId={}",
        purchase.getId(), itemId, buyerId);

    return PurchaseCreateResponse.toDto(purchase, item.getName(), item.getPrice());
  }

  // 아이템 및 구매자가 존재하는지 검증
  private void validatePurchaseRequest(Long itemId, Long buyerId) {
    if (itemId == null) {
      throw new IllegalArgumentException("아이템 ID는 필수입니다");
    }
    if (buyerId == null) {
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
