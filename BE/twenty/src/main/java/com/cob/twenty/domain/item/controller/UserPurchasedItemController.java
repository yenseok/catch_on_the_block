package com.cob.twenty.domain.item.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.item.dto.UserPurchasedItemResponse;
import com.cob.twenty.domain.item.entity.UserPurchasedItem;
import com.cob.twenty.domain.item.repository.UserPurchasedItemRepository;
import com.cob.twenty.domain.item.service.UserPurchasedItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/item/purchased")
public class UserPurchasedItemController {

  private final UserPurchasedItemService userPurchasedItemService;

  // 구매한 아이템 목록 조회
  @GetMapping("/{userId}")
  public ResponseEntity<ApiResponse<List<UserPurchasedItemResponse>>> getPurchasedItems(@PathVariable Long userId){
    List<UserPurchasedItemResponse> items = userPurchasedItemService.getPurchasedItems(userId);

    return ResponseEntity.ok(ApiResponse.success("구매한 아이템 목록 조회 성공", items));
  }

  // 다운로드
  @GetMapping("/download/{userId}/{itemId}")
  public ResponseEntity<Resource> downloadModel(@PathVariable Long userId, @PathVariable Long itemId){
    try {
      if(!userPurchasedItemService.checkDownloadPermission(userId, itemId)){
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
      }

      // 파일 다운로드 로직
      Resource resource = userPurchasedItemService.downloadGLBFile(userId, itemId);

      return ResponseEntity.ok()
          .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"model.glb\"")
          .contentType(MediaType.parseMediaType("model/gltf-binary"))
          .body(resource);

    } catch (Exception e) {
      return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
    }
  }
}
