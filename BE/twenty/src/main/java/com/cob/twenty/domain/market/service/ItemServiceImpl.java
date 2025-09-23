package com.cob.twenty.domain.market.service;

import com.cob.twenty.domain.market.entity.Item;
import com.cob.twenty.domain.market.repository.ItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

  private final ItemRepository itemRepository;

  @Override
  public Item registerItem(Item item) {
    // 입력 데이터 검증
    if (item.getName() == null || item.getName().trim().isEmpty()) {
      throw new IllegalArgumentException("상품명은 필수입니다.");
    }


    if (item.getSeller() == null) {
      throw new IllegalArgumentException("판매자 정보는 필수입니다.");

    }

    item.setAvailable(true);
    item.setSalesCount(0L);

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
    int deletedCount =  itemRepository.softDeleteByIdAndSeller(itemId, sellerId);
    return deletedCount > 0;
  }

  @Override
  @Transactional
  public void incrementSalesCount(Long itemId) {

  }
}
