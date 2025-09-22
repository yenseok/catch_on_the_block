package com.cob.twenty.domain.market.service;

import com.cob.twenty.domain.market.entity.Item;
import com.cob.twenty.domain.market.repository.ItemRepository;
import io.swagger.v3.oas.annotations.servers.Server;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

  private final ItemRepository itemRepository;

  @Override
  public Item registerItem(Item item) {
    // 입력 데이터 검증
    if (item.getName() == null || item.getName().trim().isEmpty()){
      throw new IllegalArgumentException("상품명은 필수입니다.");
    }

    if (item.getSeller() == null){
      throw new IllegalArgumentException("판매자 정보는 필수입니다.");

    }

    item.setAvailable(true);
    item.setSalesCount(0L);

    return itemRepository.save(item);
  }

  @Override
  public List<Item> getAllItems(String sortBy) {
    return List.of();
  }

  @Override
  public Item getItemById(Long itemId) {
    return null;
  }

  @Override
  public boolean deleteItem(Long itemId, Long sellerId) {
    return false;
  }

  @Override
  public void incrementSalesCount(Long itemId) {

  }
}
