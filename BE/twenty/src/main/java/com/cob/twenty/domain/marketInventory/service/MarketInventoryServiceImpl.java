package com.cob.twenty.domain.marketInventory.service;

import com.cob.twenty.domain.marketInventory.dto.MarketInventoryResponse;
import com.cob.twenty.domain.marketInventory.entity.MarketInventory;
import com.cob.twenty.domain.marketInventory.repository.MarketInventoryRepository;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;

import java.io.FileNotFoundException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MarketInventoryServiceImpl implements MarketInventoryService{

  private final MarketInventoryRepository marketInventoryRepository;
  private final UserRepository userRepository;

  @Override
  public List<MarketInventoryResponse> getPurchasedItems(Long userId) {

    if (!userRepository.existsById(userId)) {
      throw new IllegalArgumentException("존재하지 않는 userId입니다.");
    }

    return marketInventoryRepository.findByUserIdOrderByPurchasedAtDesc(userId)
      .stream()
      .map(marketInventory -> {
        String sellerName = userRepository.findById(marketInventory.getItem().getSellerId())
          .map(user -> user.getUsername())
          .orElse("알 수 없음");

        return MarketInventoryResponse.builder()
          .id(marketInventory.getId())
          .itemId(marketInventory.getItemId())
          .itemName(marketInventory.getItem().getName())
          .itemExplanation(marketInventory.getItem().getExplanation())
          .modelFileUrl(marketInventory.getItem().getModelFileUrl())
          .sellerId(marketInventory.getItem().getSellerId())
          .sellerName(sellerName)
          .price(marketInventory.getItem().getPrice().longValue())
          .purchasedAt(marketInventory.getPurchasedAt())
          .build();
      })
      .toList();
  }

  // 3D 모델 다운로드 권한 확인
  @Override
  public boolean checkDownloadPermission(Long userId, Long itemId) {
    return marketInventoryRepository.existsByUserIdAndItemId(userId, itemId);
  }

  // GLB 파일 다운로드
  @Override
  public Resource downloadGLBFile(Long userId, Long itemId) throws Exception {
    // 권한 체크
//    if (!checkDownloadPermission(userId, itemId)) {
//      throw new IllegalArgumentException("다운로드 권한이 없습니다");
//    }

    // 아이템 조회
    MarketInventory purchasedItem = marketInventoryRepository
        .findByUserIdAndItemId(userId, itemId)
        .orElseThrow(() -> new IllegalArgumentException("구매 기록을 찾을 수 없습니다") );

    String modelFileUrl = purchasedItem.getItem().getModelFileUrl();

    // 파일 경로에서 Resource 생성
    Path filePath = Paths.get(modelFileUrl);
    Resource resource = new UrlResource(filePath.toUri());

    if (!resource.exists()) {
      throw new FileNotFoundException("파일을 찾을 수 없습니다: " + modelFileUrl);
    }

    return resource;
  }
}
