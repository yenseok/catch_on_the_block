package com.cob.twenty.domain.market.service;

import com.cob.twenty.domain.market.entity.Item;
import com.cob.twenty.domain.market.repository.ItemRepository;
import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigInteger;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ItemServiceImpl implements ItemService {

  private final ItemRepository itemRepository;
  private final UserRepository userRepository;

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
    item.setPrice(BigInteger.valueOf(100000000000000000L)); // 기본 가격 0.1 ETH (wei 단위)

    // 블록체인 아이템 ID는 임시로 현재 시간의 밀리초 사용 (나중에 블록체인 연동시 실제 값으로 변경)
    item.setBlockchainItemId(System.currentTimeMillis());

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
    itemRepository.incrementSalesCount(itemId);
  }
}
