package com.cob.twenty.domain.market.service;

import com.cob.twenty.domain.blockchain.dto.BlockchainItem;
import
  com.cob.twenty.domain.blockchain.service.ItemInventoryService;
import com.cob.twenty.domain.blockchain.service.TokenService;
import com.cob.twenty.domain.blockchain.util.Web3jUtils;
import com.cob.twenty.domain.market.dto.PurchaseCreateRequest;
import com.cob.twenty.domain.market.dto.PurchaseCreateResponse;
import com.cob.twenty.domain.market.entity.Item;
import com.cob.twenty.domain.market.entity.Purchase;
import com.cob.twenty.domain.market.entity.PurchaseState;
import com.cob.twenty.domain.market.repository.ItemRepository;
import com.cob.twenty.domain.market.repository.PurchaseRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.Contract;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseServiceImpl implements PurchaseService {

  private final PurchaseRepository purchaseRepository;
  private final ItemRepository itemRepository;
  private final UserRepository userRepository;

  private final TokenService tokenService;
  private final ItemInventoryService itemInventoryService;
  private final Web3jUtils web3jUtils;

  @Override
  @Transactional
  public PurchaseCreateResponse
  createPurchase(PurchaseCreateRequest request) {
    try {
      // 1. 입력값 검증
      validatePurchaseRequest(request);

      // 2. 아이템 정보 조회 (DB + 블록체인)
      Item item = getAndValidateItem(request.getItemId());

      // 3. 구매자 정보 조회
      User buyer = getAndValidateBuyer(request.getBuyerId());

      // 4. 판매자 정보 조회
      User seller =
        userRepository.findById(item.getSellerId())
          .orElseThrow(() -> new
            IllegalArgumentException("판매자를 찾을 수 없습니다"));

      // 5. 중복 구매 확인
      checkDuplicatePurchase(buyer.getId(), item.getId());

      // 6. 잔액 확인
      validateBuyerBalance(buyer, item.getPrice());

      // 7. 블록체인 구매 실행 (approve + purchase)
      TransactionReceipt receipt =
        executePurchaseOnBlockchain(buyer, item);

      // 8. 블록체인 이벤트에서 거래 ID 추출
      Long blockchainTransactionId =
        extractTransactionIdFromReceipt(receipt);

      // 9. DB에 구매 정보 저장
      Purchase purchase = savePurchaseToDatabase(buyer,
        seller, item, blockchainTransactionId, receipt);

      // 10. 아이템 상태 업데이트 (판매 완료)
      updateItemAfterPurchase(item);

      // 11. 사용자 잔액 업데이트
      updateUserBalancesAfterPurchase(buyer, seller, item.getPrice());

      log.info("구매 완료: 구매자={}, 아이템={}, 거래ID={}",
        buyer.getId(), item.getId(),
        blockchainTransactionId);

      return PurchaseCreateResponse.fromEntity(
        purchase,
        item.getName(),
        web3jUtils.weiToCTB(item.getPrice())
      );

    } catch (IllegalArgumentException e) {
      log.warn("구매 실패 - 입력값 오류: {}", e.getMessage());
      return PurchaseCreateResponse.error(e.getMessage());
    } catch (Exception e) {
      log.error("구매 실패 - 시스템 오류: {}", e.getMessage(),
        e);
      return PurchaseCreateResponse.error("구매 처리 중 오류가 발생했습니다: " + e.getMessage());
    }
  }

  private void validatePurchaseRequest(PurchaseCreateRequest
                                         request) {
    if (request.getItemId() == null) {
      throw new IllegalArgumentException("아이템 ID는 필수입니다");
    }
    if (request.getBuyerId() == null) {
      throw new IllegalArgumentException("구매자 ID는 필수입니다");
    }
  }

  private Item getAndValidateItem(Long itemId) {
    Item item = itemRepository.findById(itemId)
      .orElseThrow(() -> new
        IllegalArgumentException("존재하지 않는 아이템입니다"));

    if (!item.getAvailable()) {
      throw new IllegalArgumentException("판매 완료된 아이템입니다");
    }

    return item;
  }

  private User getAndValidateBuyer(Long buyerId) {
    User buyer = userRepository.findById(buyerId)
      .orElseThrow(() -> new
        IllegalArgumentException("존재하지 않는 구매자입니다"));

    if (buyer.getWalletAddress() == null ||
      buyer.getWalletAddress().isEmpty()) {
      throw new IllegalArgumentException("구매자의 지갑 주소가 설정되지 않았습니다");
    }

    return buyer;
  }

  private void checkDuplicatePurchase(Long buyerId, Long itemId) {
    boolean exists =
      purchaseRepository.existsByBuyerIdAndItemId(buyerId, itemId);
    if (exists) {
      throw new IllegalArgumentException("이미 구매한 아이템입니다");
    }
  }

  private void validateBuyerBalance(User buyer, BigInteger
    itemPrice) throws Exception {
    // 블록체인에서 실제 잔액 조회
    BigInteger actualBalance =
      tokenService.getBalance(buyer.getWalletAddress());

    if (actualBalance.compareTo(itemPrice) < 0) {
      throw new IllegalArgumentException(
        String.format("잔액이 부족합니다. 필요: %s CTB, 보유: %s CTB",
          web3jUtils.weiToCTB(itemPrice),
          web3jUtils.weiToCTB(actualBalance))
      );
    }

    // DB 잔액도 동기화
    buyer.updateTokenBalance(actualBalance);
    userRepository.save(buyer);
  }

  private TransactionReceipt executePurchaseOnBlockchain(User
                                                           buyer, Item item) throws Exception {
    // 블록체인에서 구매 실행
    return itemInventoryService.purchaseItem(
      BigInteger.valueOf(item.getBlockchainItemId()),
      buyer.getWalletAddress()
    );
  }

  private Long extractTransactionIdFromReceipt(TransactionReceipt receipt) {
    // ItemPurchased 이벤트에서 transactionId 추출
    Event event = new Event("ItemPurchased",
      Arrays.asList(
        new TypeReference<Uint256>(true) {},  // itemId
        new TypeReference<Address>(true) {},  // buyer
        new TypeReference<Address>(true) {},  // seller
        new TypeReference<Uint256>() {},      // transactionId
        new TypeReference<Uint256>() {}       // price
      )
    );

    // 이벤트 시그니처로 필터링
    String eventSignature = EventEncoder.encode(event);

    for (org.web3j.protocol.core.methods.response.Log eventLog : receipt.getLogs()) {
      if (eventLog.getTopics().get(0).equals(eventSignature)) {
        try {
          // non-indexed 파라미터에서 transactionId 추출
          List<Type> nonIndexedValues = FunctionReturnDecoder.decode(
            eventLog.getData(),
            event.getNonIndexedParameters()
          );

          BigInteger transactionId = (BigInteger) nonIndexedValues.get(0).getValue();
          return transactionId.longValue();

        } catch (Exception e) {
          log.error("이벤트 파싱 중 오류 발생", e);
        }
      }
    }

    throw new RuntimeException("구매 이벤트를 찾을 수 없습니다");
  }

  private Purchase savePurchaseToDatabase(User buyer, User seller,
                                          Item item,
                                          Long
                                            blockchainTransactionId, TransactionReceipt receipt) {
    Purchase purchase = Purchase.builder()
      .blockchainTransactionId(blockchainTransactionId)
      .itemId(item.getId())
      .buyerId(buyer.getId())
      .buyerAddress(buyer.getWalletAddress())
      .sellerId(seller.getId())
      .sellerAddress(seller.getWalletAddress())
      .price(item.getPrice())
      .status(PurchaseState.PURCHASED)
      .purchaseTxHash(receipt.getTransactionHash())
      .build();

    return purchaseRepository.save(purchase);
  }

  private void updateItemAfterPurchase(Item item) {
    item.incrementSalesCount();
    item.updateAvailability(false);
    itemRepository.save(item);
  }

  private void updateUserBalancesAfterPurchase(User buyer, User
    seller, BigInteger price) throws Exception {
    // 구매자 잔액 차감
    BigInteger newBuyerBalance =
      buyer.getTokenBalance().subtract(price);
    buyer.updateTokenBalance(newBuyerBalance);

    // 판매자 잔액 증가
    BigInteger newSellerBalance =
      seller.getTokenBalance().add(price);
    seller.updateTokenBalance(newSellerBalance);

    userRepository.save(buyer);
    userRepository.save(seller);
  }

  @Override
  public List<Purchase> getPurchasesByBuyer(Long buyerId) {
    return
      purchaseRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId);
  }

  @Override
  public List<Purchase> getSalesBySeller(Long sellerId) {
    return
      purchaseRepository.findBySellerIdOrderByCreatedAtDesc(sellerId);
  }

  @Override
  public Purchase getPurchaseById(Long purchaseId) {
    return purchaseRepository.findById(purchaseId)
      .orElseThrow(() -> new
        IllegalArgumentException("존재하지 않는 구매 정보입니다"));
  }

  @Override
  @Transactional
  public Purchase updatePurchaseStatus(Long purchaseId) {
    // 블록체인과 동기화하여 상태 업데이트하는 로직
    // 추후 이벤트 리스닝으로 자동화 예정
    Purchase purchase = getPurchaseById(purchaseId);

    // TODO: 블록체인에서 실제 상태 조회 후 업데이트

    return purchase;
  }
}
