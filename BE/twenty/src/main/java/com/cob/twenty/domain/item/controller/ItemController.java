package com.cob.twenty.domain.item.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.item.dto.ItemRegisterRequest;
import com.cob.twenty.domain.item.dto.ItemResponse;
import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.item.service.ItemService;
import com.cob.twenty.domain.item.service.FileUploadService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.math.BigInteger;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/market/item")
public class ItemController {

  private final ItemService itemService;
  private final FileUploadService fileUploadService;

  @PostMapping
  public ResponseEntity<ApiResponse<ItemResponse>> registerItem(
      @RequestParam("name") String name,
      @RequestParam("explanation") String explanation,
      @RequestParam("price") BigInteger price,
      @RequestParam("file") MultipartFile file,
      HttpSession session) {
    try {
      Long sellerId = (Long) session.getAttribute("userId");
      if (sellerId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiResponse.error("로그인이 필요합니다."));
      }

      // 파일 검증
      if (file.isEmpty()) {
        return ResponseEntity.badRequest()
            .body(ApiResponse.error("GLB 파일을 선택해주세요."));
      }

      if (!isGlbFile(file)) {
        return ResponseEntity.badRequest()
            .body(ApiResponse.error("GLB 파일만 업로드 가능합니다."));
      }

      // 파일 업로드
      String fileUrl = fileUploadService.uploadGlbFile(file);

      // Item 엔티티 생성
      Item item = Item.builder()
          .name(name)
          .explanation(explanation)
          .sellerId(sellerId)
          .price(price)
          .modelFileUrl(fileUrl)
          .build();

      // 상품 등록
      Item registeredItem = itemService.registerItem(item);

      String sellerName = itemService.getSellernName(item.getSellerId());

      // Entity를 Response Dto로 변환
      ItemResponse response = ItemResponse.toDto(registeredItem, sellerName);

      return ResponseEntity.ok(ApiResponse.success("상품이 성공적으로 등록되었습니다.", response));

    } catch (Exception e) {
      return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
    }
  }

  private boolean isGlbFile(MultipartFile file) {
    String filename = file.getOriginalFilename();
    return filename != null && filename.toLowerCase().endsWith(".glb");
  }

  @GetMapping
  public ResponseEntity<ApiResponse<List<ItemResponse>>> getAllItems(
      @RequestParam(value = "sortBy", defaultValue = "latest") String sortBy) {
    try {
      // 최신순 조회 시 "latest"값 사용
      if ("latest".equals(sortBy)) {
        List<Item> items = itemService.getAllItems(sortBy);

        List<ItemResponse> responses = items.stream()
            .map(item -> {
              String sellerName = itemService.getSellernName(item.getSellerId());
              return ItemResponse.toDto(item, sellerName);
            })
            .toList();

        return ResponseEntity.ok(ApiResponse.success("최신순으로 상품 목록을 조회했습니다.", responses));
      } else if ("sales".equals(sortBy)) {
        List<Item> items = itemService.getAllItems(sortBy);

        List<ItemResponse> responses = items.stream()
            .map(item -> {
              String sellerName = itemService.getSellernName(item.getSellerId());
              return ItemResponse.toDto(item, sellerName);
            })
            .toList();

        return ResponseEntity.ok(ApiResponse.success("판매량순으로 상품 목록을 조회했습니다.", responses));
      }

      return ResponseEntity.badRequest()
          .body(ApiResponse.error("지원하지 않는 정렬 옵션입니다."));


    } catch (Exception e) {
      return ResponseEntity.internalServerError()
          .body(ApiResponse.error("상품 목록 조회 중 오류가 발생했습니다:" + e.getMessage()));

    }
  }

  @GetMapping("/{id}")
  public ResponseEntity<ApiResponse<ItemResponse>> getItemById(@PathVariable Long id
  ) {
    try {
      Item item = itemService.getItemById(id);
      String sellerName = itemService.getSellernName(item.getSellerId());

      ItemResponse response = ItemResponse.toDto(item, sellerName);

      return ResponseEntity.ok(ApiResponse.success("상품 정보를 성공적으로 조회했습니다.", response));

    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest()
          .body(ApiResponse.error(e.getMessage()));

    } catch (Exception e) {
      return ResponseEntity.internalServerError()
          .body(ApiResponse.error("상품 상세 조회 중 오류가 발생했습니다."));

    }
  }

  @PutMapping("/{id}/availability")
  public ResponseEntity<ApiResponse<String>> toggleItemAvailability(
      @PathVariable Long id,
      @RequestParam Long sellerId,
      @RequestParam Boolean available) {
    try {
      boolean success = itemService.updateItemAvailability(id, sellerId, available);

      if (success) {
        String message = available ? "상품이 활성화되었습니다." : "상품이 비활성화되었습니다.";
        return ResponseEntity.ok(ApiResponse.success(message, null));
      } else {
        return ResponseEntity.badRequest().body(ApiResponse.error("상품 상태 변경에 실패했습니다."));
      }

    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));

    } catch (Exception e) {
      return ResponseEntity.internalServerError()
          .body(ApiResponse.error("상품 상태 변경 중 오류가 발생했습니다: " + e.getMessage()));
    }
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<ApiResponse<String>> deleteItem(@PathVariable Long id, HttpSession session) {
    try {
      Long sellerId = (Long) session.getAttribute("userId");
      if (sellerId == null) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
            .body(ApiResponse.error("로그인이 필요합니다."));
      }

      boolean isDeleted = itemService.deleteItem(id, sellerId);

      if (isDeleted) {
        return ResponseEntity.ok(ApiResponse.success("상품이 성공적으로 삭제되었습니다.", null));
      } else {
        return ResponseEntity.badRequest().body(ApiResponse.error("상품 삭제에 실패했습니다."));

      }

    } catch (IllegalArgumentException e) {
      return ResponseEntity.badRequest()
          .body(ApiResponse.error(e.getMessage()));

    } catch (Exception e) {
      return ResponseEntity.internalServerError()
          .body(ApiResponse.error("상품 삭제 중 오류가 발생했습니다: " + e.getMessage()));

    }
  }


}
