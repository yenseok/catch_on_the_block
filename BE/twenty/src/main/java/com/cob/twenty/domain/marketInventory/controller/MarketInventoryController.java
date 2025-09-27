package com.cob.twenty.domain.marketInventory.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.marketInventory.dto.MarketInventoryResponse;
import com.cob.twenty.domain.marketInventory.service.MarketInventoryService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

import org.springframework.boot.actuate.autoconfigure.observation.ObservationProperties.Http;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.FileNotFoundException;
import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/market/inventory")
public class MarketInventoryController {

  private final MarketInventoryService marketInventoryService;

  // 구매한 아이템 목록 조회
  @GetMapping
  public ResponseEntity<ApiResponse<List<MarketInventoryResponse>>> getPurchasedItems(HttpSession session) {
    try {
      Long userId = (Long) session.getAttribute("userId");
      if (userId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiResponse.error("로그인이 필요합니다."));
      }

      List<MarketInventoryResponse> items = marketInventoryService.getPurchasedItems(userId);

      return ResponseEntity.ok(ApiResponse.success("구매한 아이템 목록 조회 성공", items));
    } catch (Exception e) {
      return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
    }
  }

  // 다운로드
  @GetMapping("/download/{itemId}")
  public ResponseEntity<Resource> downloadModel(HttpSession session, @PathVariable Long itemId) {
    try {
      Long userId = (Long) session.getAttribute("userId");
      if (userId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
      }
      
      if (!marketInventoryService.checkDownloadPermission(userId, itemId)) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
      }

      // 파일 다운로드 로직
      Resource resource = marketInventoryService.downloadGLBFile(userId, itemId);

      return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"model.glb\"")
        .contentType(MediaType.parseMediaType("model/gltf-binary"))
        .body(resource);

    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest().build();
    } catch (FileNotFoundException e) {
      return ResponseEntity.notFound().build();
    } catch (Exception e) {
      return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
    }
  }
}
