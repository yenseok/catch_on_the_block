package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.item.repository.ItemRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import com.cob.twenty.domain.blockchain.service.ContractService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

  private final ItemRepository itemRepository;
  private final UserRepository userRepository;
  private final ContractService contractService;

  @Override
  @Transactional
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

    String blockchainTxHash = null;

    // 1. 먼저 블록체인에 아이템 등록 시도
    if (contractService.isContractConfigured()) {
      try {
        log.info("Registering item on blockchain first: name={}", item.getName());
        blockchainTxHash = contractService.registerItemOnBlockchain(
            item.getName(),
            item.getExplanation() != null ? item.getExplanation() : "",
            item.getPrice(),
            item.getModelFileUrl() != null ? item.getModelFileUrl() : "", // GLB file hash
            "" // image URL placeholder
        );
        log.info("Item successfully registered on blockchain: txHash={}", blockchainTxHash);
      } catch (Exception e) {
        log.error("Failed to register item on blockchain, proceeding with DB only: {}", e.getMessage());
        // 블록체인 실패시 DB만 저장하도록 계속 진행
        // 실제 운영에서는 블록체인 실패시 전체 실패할지 결정
      }
    } else {
      log.warn("Blockchain contract not configured, registering only in database");
    }

    // 2. DB에 아이템 저장
    Item itemToSave = Item.builder()
      .name(item.getName())
      .explanation(item.getExplanation())
      .sellerId(item.getSellerId())
      .price(item.getPrice())
      .modelFileUrl(item.getModelFileUrl())
      .available(true)
      .salesCount(0L)
      .build();

    Item savedItem = itemRepository.save(itemToSave);

    if (blockchainTxHash != null) {
      log.info("Item registered successfully: DB_ID={}, Blockchain_TxHash={}",
          savedItem.getId(), blockchainTxHash);
    }

    return savedItem;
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
    if (!itemRepository.existsById(itemId)) {
      throw new IllegalArgumentException("존재하지 않는 itemId입니다");
    }

    return itemRepository.findByIdAndAvailableTrue(itemId)
      .orElseThrow(() -> new IllegalArgumentException("상품을 찾을 수 없습니다: " + itemId));

  }

  @Override
  public String getSellernName(Long sellerId) {
    User seller = userRepository.findById(sellerId)
        .orElseThrow(() -> new IllegalArgumentException("존재하지 않는 판매자입니다." + sellerId));
    return seller.getUsername();
  }

  @Override
  @Transactional
  public boolean deleteItem(Long itemId, Long sellerId) {
    if (!userRepository.existsById(sellerId)) {
      throw new IllegalArgumentException("존재하지 않는 sellerId입니다");
    }

    if (!itemRepository.existsById(itemId)) {
      throw new IllegalArgumentException("존재하지 않는 itemId입니다");
    }

    int deletedCount = itemRepository.softDeleteByIdAndSeller(itemId, sellerId);
    return deletedCount > 0;
  }

  @Override
  @Transactional
  public void incrementSalesCount(Long itemId) {
    itemRepository.incrementSalesCount(itemId);
  }

  @Override
  @Transactional
  public boolean updateItemAvailability(Long itemId, Long sellerId, Boolean available) {
    if (!userRepository.existsById(sellerId)) {
      throw new IllegalArgumentException("존재하지 않는 판매자입니다.");
    }

    if (!itemRepository.existsById(itemId)) {
      throw new IllegalArgumentException("존재하지 않는 상품입니다.");
    }

    // 해당 판매자의 상품인지 확인
    Item item = itemRepository.findById(itemId)
        .orElseThrow(() -> new IllegalArgumentException("상품을 찾을 수 없습니다."));

    if (!item.getSellerId().equals(sellerId)) {
      throw new IllegalArgumentException("본인의 상품만 수정할 수 있습니다.");
    }

    // 1. 블록체인에서 아이템 상태 업데이트 시도
    String blockchainTxHash = null;
    if (contractService.isContractConfigured()) {
      try {
        log.info("Updating item availability on blockchain: itemId={}, available={}", itemId, available);
        blockchainTxHash = contractService.updateItemAvailabilityOnBlockchain(itemId, available);
        log.info("Item availability updated on blockchain: itemId={}, txHash={}", itemId, blockchainTxHash);
      } catch (Exception e) {
        log.error("Failed to update item availability on blockchain: {}", e.getMessage());
        // 블록체인 실패해도 DB는 업데이트 진행
      }
    }

    // 2. DB에서 상품 활성화/비활성화 상태 변경
    item.updateAvailability(available);
    itemRepository.save(item);

    log.info("Item availability updated successfully: itemId={}, sellerId={}, available={}, blockchainTx={}",
        itemId, sellerId, available, blockchainTxHash != null ? blockchainTxHash : "N/A");

    return true;
  }
}
