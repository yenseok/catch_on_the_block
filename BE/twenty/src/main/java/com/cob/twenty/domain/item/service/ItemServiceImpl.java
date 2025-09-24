package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.blockchain.service.ItemInventoryService;
import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.item.repository.ItemRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.math.BigInteger;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

  private final ItemRepository itemRepository;
  private final UserRepository userRepository;
  private final ItemInventoryService itemInventoryService;

  @Override
  public Item registerItem(Item item) {
    // 입력 데이터 검증
    if (item.getName() == null || item.getName().trim().isEmpty()) {
      throw new IllegalArgumentException("상품명은 필수입니다.");
    }

    if (item.getSellerId() == null) {
      throw new IllegalArgumentException("판매자 정보는 필수입니다.");
    }

    // 판매자 정보 조회
    User seller = userRepository.findById(item.getSellerId())
      .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 판매자입니다."));

    // 백엔드에서 자동 설정하는 필수 필드들
    item.setAvailable(true);
    item.setSalesCount(0L);
    item.setSellerAddress(seller.getWalletAddress());

    try {
      // 블록체인에 아이템 등록
      TransactionReceipt receipt = itemInventoryService.registerItem(
        item.getName(),
        item.getExplanation(),
        item.getPrice(),
        item.getGlbFileHash() != null ? item.getGlbFileHash() : "",
        seller.getWalletAddress()
      );

      // 트랜잭션 해시 저장
      item.setBlockchainTxHash(receipt.getTransactionHash());

      // blockchainItemId는 일단 null로 저장 (나중에 이벤트 파싱으로 구현)
      item.setBlockchainItemId(null);

    } catch (Exception e) {
      log.error("블록체인 아이템 등록 실패: ", e);
      throw new RuntimeException("블록체인 아이템 등록에 실패했습니다: " + e.getMessage());
    }

    return itemRepository.save(item);
  }

  @Override
  public List<Item> getAllItems(String sortBy) {

    // 최신순 정렬인 경우
    if ("latest".equals(sortBy)) {
      return itemRepository.findAllByAvailableTrueOrderByRegisteredAtDesc();
    } else if ("sales".equals(sortBy)) {
      return itemRepository.findAllByAvailableTrueOrderBySalesCountDesc();
    }

    throw new IllegalArgumentException("지원하지 않는 정렬 옵션: " + sortBy);

  }

  @Override
  public Item getItemById(Long itemId) {
    return itemRepository.findByIdAndAvailableTrue(itemId)
      .orElseThrow(() -> new IllegalArgumentException("상품을 찾을 수 없습니다: " + itemId));

  }

  @Override
  @Transactional
  public boolean deleteItem(Long itemId, Long sellerId) {
    int deletedCount = itemRepository.softDeleteByIdAndSeller(itemId, sellerId);
    return deletedCount > 0;
  }

  @Override
  @Transactional
  public void incrementSalesCount(Long itemId) {
    itemRepository.incrementSalesCount(itemId);
  }
}
