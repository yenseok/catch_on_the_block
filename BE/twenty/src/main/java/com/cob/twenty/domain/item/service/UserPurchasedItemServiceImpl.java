package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.item.dto.UserPurchasedItemResponse;
import com.cob.twenty.domain.item.entity.UserPurchasedItem;
import com.cob.twenty.domain.item.repository.UserPurchasedItemRepository;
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
public class UserPurchasedItemServiceImpl implements UserPurchasedItemService{

  private final UserPurchasedItemRepository userPurchasedItemRepository;

  @Override
  public List<UserPurchasedItemResponse> getPurchasedItems(Long userId) {
    return userPurchasedItemRepository.findByUserIdOrderByPurchasedAtDesc(userId)
      .stream()
      .map(UserPurchasedItemResponse::toDto)
      .toList();
  }

  // 3D 모델 다운로드 권한 확인
  @Override
  public boolean checkDownloadPermission(Long userId, Long itemId) {
    return userPurchasedItemRepository.existsByUserIdAndItemId(userId, itemId);
  }

  // GLB 파일 다운로드
  @Override
  public Resource downloadGLBFile(Long userId, Long itemId) throws Exception {
    // 권한 체크
    if (!checkDownloadPermission(userId, itemId)) {
      throw new IllegalArgumentException("다운로드 권한이 없습니다");
    }

    // 아이템 조회
    UserPurchasedItem purchasedItem = userPurchasedItemRepository
        .findByUserIdAndItemId(userId, itemId)
        .orElseThrow(() -> new IllegalArgumentException("구매 기록을 찾을 수 없습니다"));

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
