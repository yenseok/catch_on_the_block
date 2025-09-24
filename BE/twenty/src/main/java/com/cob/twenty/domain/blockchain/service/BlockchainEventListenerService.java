package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.config.blockchain.ContractAddresses;
import com.cob.twenty.domain.market.entity.Item;
import com.cob.twenty.domain.market.entity.Purchase;
import com.cob.twenty.domain.market.entity.PurchaseState;
import com.cob.twenty.domain.market.repository.ItemRepository;
import com.cob.twenty.domain.market.repository.PurchaseRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.web3j.abi.EventEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Event;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.Utf8String;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.Log;

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BlockchainEventListenerService implements ApplicationRunner {

  private final Web3j web3j;
  private final ContractAddresses contractAddresses;
  private final ItemRepository itemRepository;
  private final PurchaseRepository purchaseRepository;
  private final UserRepository userRepository;

  @Override
  public void run(ApplicationArguments args) {
    log.info("블록체인 이벤트 리스너 시작");

    listenItemRegistered();
    listenItemPurchased();
    listenTransactionCompleted();
    listenTransactionCancelled();

    log.info("모든 블록체인 이벤트 리스너 등록 완료");
  }

  /**
   * ItemRegistered 이벤트 리스닝
   * 새로운 아이템이 블록체인에 등록될 때 DB에 동기화
   */
  private void listenItemRegistered() {
    Event event = new Event(
      "ItemRegistered",
      Arrays.asList(
        new TypeReference<Uint256>(true) {},  //itemId (indexed)
        new TypeReference<Address>(true) {},  //seller (indexed)
        new TypeReference<Utf8String>() {},   //name
        new TypeReference<Utf8String>() {},   //explanation
        new TypeReference<Uint256>() {},      //price
        new TypeReference<Utf8String>() {},   //glbFileHash
        new TypeReference<Utf8String>() {},   //imageUrl
        new TypeReference<Uint256>() {}       //registeredAt
      )
    );

    EthFilter filter = new EthFilter(
      DefaultBlockParameterName.LATEST,
      DefaultBlockParameterName.LATEST,
      contractAddresses.getInventory().getAddress()
    );
    filter.addSingleTopic(EventEncoder.encode(event));

    web3j.ethLogFlowable(filter).subscribe(eventLog -> {
      try {
        List<String> topics = eventLog.getTopics();
        String data = eventLog.getData();

        // indexed 파라미터 (topics에서 추출, 첫 번째는 이벤트 시그니처)
        BigInteger itemId = new BigInteger(topics.get(1).substring(2), 16);
        String sellerAddress = "0x" + topics.get(2).substring(26); // Address는 32바이트이므로 마지막 20바이트만

        // non-indexed 파라미터 (data에서 디코딩)
        List<Type> nonIndexedValues = FunctionReturnDecoder.decode(
          data,
          event.getNonIndexedParameters()
        );

        String name = (String) nonIndexedValues.get(0).getValue();
        String explanation = (String) nonIndexedValues.get(1).getValue();
        BigInteger price = (BigInteger) nonIndexedValues.get(2).getValue();
        String glbFileHash = (String) nonIndexedValues.get(3).getValue();
        String imageUrl = (String) nonIndexedValues.get(4).getValue();
        BigInteger registeredAt = (BigInteger) nonIndexedValues.get(5).getValue();

        log.info("ItemRegistered 이벤트 수신: itemId={}, seller={}, name={}", itemId, sellerAddress, name);

        syncItemRegistered(itemId, sellerAddress,
          name, explanation, price, glbFileHash, imageUrl,
          registeredAt, eventLog.getTransactionHash());

      } catch (Exception e) {
        log.error("ItemRegistered 이벤트 처리 중 오류 발생", e);
      }
    }, error -> {
      log.error("ItemRegistered 이벤트 리스닝 중 오류 발생", error);
    });
  }

  /**
   * ItemPurchased 이벤트 리스닝
   * 아이템 구매 시 DB 동기화
   */
  private void listenItemPurchased() {
    Event event = new Event(
      "ItemPurchased",
      Arrays.asList(
        new TypeReference<Uint256>(true) {},  //itemId
        new TypeReference<Address>(true) {},  //buyer
        new TypeReference<Address>(true) {},  //seller
        new TypeReference<Uint256>() {},      //transactionId
        new TypeReference<Uint256>() {}       //price
      )
    );

    EthFilter filter = new EthFilter(
      DefaultBlockParameterName.LATEST,
      DefaultBlockParameterName.LATEST,
      contractAddresses.getInventory().getAddress()
    );
    filter.addSingleTopic(EventEncoder.encode(event));

    web3j.ethLogFlowable(filter).subscribe(eventLog -> {
      try {
        List<String> topics = eventLog.getTopics();
        String data = eventLog.getData();

        // indexed 파라미터 (topics에서 추출)
        BigInteger itemId = new BigInteger(topics.get(1).substring(2), 16);
        String buyerAddress = "0x" + topics.get(2).substring(26);
        String sellerAddress = "0x" + topics.get(3).substring(26);

        // non-indexed 파라미터 (data에서 디코딩)
        List<Type> nonIndexedValues = FunctionReturnDecoder.decode(
          data,
          event.getNonIndexedParameters()
        );

        BigInteger transactionId = (BigInteger) nonIndexedValues.get(0).getValue();
        BigInteger price = (BigInteger) nonIndexedValues.get(1).getValue();

        log.info("ItemPurchased 이벤트 수신: transactionId={}, itemId={}, buyer={}",
          transactionId, itemId, buyerAddress);

        syncItemPurchased(transactionId, itemId,
          buyerAddress, sellerAddress, price,
          eventLog.getTransactionHash());

      } catch (Exception e) {
        log.error("ItemPurchased 이벤트 처리 중 오류 발생", e);
      }
    }, error -> {
      log.error("ItemPurchased 이벤트 리스닝 중 오류 발생", error);
    });
  }

  /**
   * TransactionCompleted 이벤트 리스닝
   * 거래 완료 시 DB 동기화
   */
  private void listenTransactionCompleted() {
    Event event = new Event(
      "TransactionCompleted",
      Arrays.asList(
        new TypeReference<Uint256>(true) {},  //transactionId
        new TypeReference<Uint256>(true) {},  //itemId
        new TypeReference<Address>() {},      //buyer
        new TypeReference<Address>() {},      //seller
        new TypeReference<Uint256>() {}       //amount
      )
    );

    EthFilter filter = new EthFilter(
      DefaultBlockParameterName.LATEST,
      DefaultBlockParameterName.LATEST,
      contractAddresses.getEscrow().getAddress()
    );
    filter.addSingleTopic(EventEncoder.encode(event));

    web3j.ethLogFlowable(filter).subscribe(eventLog -> {
      try {
        List<String> topics = eventLog.getTopics();
        String data = eventLog.getData();

        // indexed 파라미터 (topics에서 추출)
        BigInteger transactionId = new BigInteger(topics.get(1).substring(2), 16);
        BigInteger itemId = new BigInteger(topics.get(2).substring(2), 16);

        // non-indexed 파라미터 (data에서 디코딩)
        List<Type> nonIndexedValues = FunctionReturnDecoder.decode(
          data,
          event.getNonIndexedParameters()
        );

        log.info("TransactionCompleted 이벤트 수신: transactionId={}, itemId={}", transactionId, itemId);

        syncTransactionCompleted(transactionId, eventLog.getTransactionHash());

      } catch (Exception e) {
        log.error("TransactionCompleted 이벤트 처리 중 오류 발생", e);
      }
    }, error -> {
      log.error("TransactionCompleted 이벤트 리스닝 중 오류 발생", error);
    });
  }

  /**
   * TransactionCancelled 이벤트 리스닝
   * 거래 취소 시 DB 동기화
   */
  private void listenTransactionCancelled() {
    Event event = new Event(
      "TransactionCancelled",
      Arrays.asList(
        new TypeReference<Uint256>(true) {},  //transactionId
        new TypeReference<Uint256>(true) {},  //itemId
        new TypeReference<Address>() {},      //buyer
        new TypeReference<Uint256>() {}       //amount
      )
    );

    EthFilter filter = new EthFilter(
      DefaultBlockParameterName.LATEST,
      DefaultBlockParameterName.LATEST,
      contractAddresses.getEscrow().getAddress()
    );
    filter.addSingleTopic(EventEncoder.encode(event));

    web3j.ethLogFlowable(filter).subscribe(eventLog -> {
      try {
        List<String> topics = eventLog.getTopics();
        String data = eventLog.getData();

        // indexed 파라미터 (topics에서 추출)
        BigInteger transactionId = new BigInteger(topics.get(1).substring(2), 16);
        BigInteger itemId = new BigInteger(topics.get(2).substring(2), 16);

        // non-indexed 파라미터 (data에서 디코딩)
        List<Type> nonIndexedValues = FunctionReturnDecoder.decode(
          data,
          event.getNonIndexedParameters()
        );

        log.info("TransactionCancelled 이벤트 수신: transactionId={}, itemId={}", transactionId, itemId);

        syncTransactionCancelled(transactionId, itemId);

      } catch (Exception e) {
        log.error("TransactionCancelled 이벤트 처리 중 오류 발생", e);
      }
    }, error -> {
      log.error("TransactionCancelled 이벤트 리스닝 중 오류 발생", error);
    });
  }

  @Transactional
  protected void syncItemRegistered(BigInteger itemId,
                                    String sellerAddress, String name,
                                    String explanation,
                                    BigInteger price, String glbFileHash,
                                    String imageUrl,
                                    BigInteger registeredAt, String txHash) {

    // 판매자 정보 조회
    User seller = userRepository.findByWalletAddress(sellerAddress)
      .orElseThrow(() -> new RuntimeException("판매자를 찾을 수 없습니다: " + sellerAddress));

    // 아이템이 이미 존재하는지 확인
    if (itemRepository.existsById(itemId.longValue())) {
      log.warn("이미 존재하는 아이템입니다: {}", itemId);
      return;
    }

    // 새 아이템 생성
    Item item = Item.builder()
      .id(itemId.longValue())
      .blockchainItemId(itemId.longValue())
      .name(name)
      .explanation(explanation)
      .price(price)
      .sellerId(seller.getId())
      .sellerAddress(sellerAddress)
      .glbFileHash(glbFileHash)
      .imageUrl(imageUrl)
      .blockchainTxHash(txHash)
      .available(true)
      .salesCount(0L)
      .build();

    itemRepository.save(item);
    log.info("새 아이템 동기화 완료: {}", itemId);
  }

  @Transactional
  protected void syncItemPurchased(BigInteger transactionId, BigInteger itemId,
                                   String buyerAddress, String sellerAddress,
                                   BigInteger price, String txHash) {

    // 구매 정보가 이미 존재하는지 확인
    if (purchaseRepository.findByBlockchainTransactionId(transactionId.longValue()).isPresent()) {
      log.warn("이미 존재하는 구매 정보입니다: {}", transactionId);
      return;
    }

    // 사용자 정보 조회
    User buyer = userRepository.findByWalletAddress(buyerAddress)
      .orElseThrow(() -> new RuntimeException("구매자를 찾을 수 없습니다: " + buyerAddress));
    User seller = userRepository.findByWalletAddress(sellerAddress)
      .orElseThrow(() -> new RuntimeException("판매자를 찾을 수 없습니다: " + sellerAddress));

    // 구매 정보 생성
    Purchase purchase = Purchase.builder()
      .blockchainTransactionId(transactionId.longValue())
      .itemId(itemId.longValue())
      .buyerId(buyer.getId())
      .buyerAddress(buyerAddress)
      .sellerId(seller.getId())
      .sellerAddress(sellerAddress)
      .price(price)
      .status(PurchaseState.PURCHASED)
      .purchaseTxHash(txHash)
      .build();

    purchaseRepository.save(purchase);

    // 아이템 상태 업데이트
    itemRepository.updateAvailable(itemId.longValue(), false);
    itemRepository.incrementSalesCount(itemId.longValue());

    log.info("구매 정보 동기화 완료: transactionId={}", transactionId);
  }

  @Transactional
  protected void syncTransactionCompleted(BigInteger transactionId, String completionTxHash) {

    // 구매 상태를 COMPLETED로 업데이트
    purchaseRepository.updateStatusByBlockchainTransactionId(transactionId.longValue(), PurchaseState.COMPLETED);
    purchaseRepository.updateCompletionTxHash(transactionId.longValue(), completionTxHash);

    log.info("거래 완료 동기화: transactionId={}", transactionId);
  }

  @Transactional
  protected void syncTransactionCancelled(BigInteger transactionId, BigInteger itemId) {

    // 구매 상태를 CANCELLED로 업데이트
    purchaseRepository.updateStatusByBlockchainTransactionId(transactionId.longValue(), PurchaseState.CANCELLED);

    // 아이템을 다시 판매 가능 상태로 변경
    itemRepository.updateAvailable(itemId.longValue(), true);

    log.info("거래 취소 동기화: transactionId={}, itemId={}", transactionId, itemId);
  }
}
