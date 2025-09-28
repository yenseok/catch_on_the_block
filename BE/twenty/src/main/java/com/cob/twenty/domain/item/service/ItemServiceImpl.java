package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.item.repository.ItemRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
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

    // DB에 아이템 저장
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

    log.info("Item registered successfully: DB_ID={}", savedItem.getId());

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

}
