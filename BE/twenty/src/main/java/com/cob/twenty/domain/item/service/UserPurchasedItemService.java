package com.cob.twenty.domain.item.service;

import com.cob.twenty.domain.item.dto.UserPurchasedItemResponse;
import com.cob.twenty.domain.item.entity.UserPurchasedItem;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public interface UserPurchasedItemService {
  // 구매 인벤토리 조회
  List<UserPurchasedItemResponse> getPurchasedItems(Long userId);

  // 3D 모델 다운로드 권한 확인
  boolean checkDownloadPermission(Long userId, Long itemId);

  // GLB 파일 다운로드
  Resource downloadGLBFile(Long userId, Long itemId) throws Exception;

}
