package com.cob.twenty.domain.purchase.dto;


import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.purchase.entity.PurchaseState;
import lombok.Builder;
import lombok.Data;

import java.math.BigInteger;
import java.time.LocalDateTime;


@Data
@Builder
public class PurchaseCreateResponse {

  private Long id;
  private Long itemId;
  private String itemName;
  private BigInteger price;

  private Long buyerId;
  private String buyerAddress;
  private Long sellerId;

  private PurchaseState status;
  private String statusDescription;

  private LocalDateTime createdAt;

  private boolean success;
  private String message;

  public static PurchaseCreateResponse fromEntity(Purchase purchase, String itemName, BigInteger price) {
    return PurchaseCreateResponse.builder()
      .id(purchase.getId())
      .itemId(purchase.getItemId())
      .itemName(itemName)
      .price(purchase.getPrice())
      .buyerId(purchase.getBuyerId())
      .buyerAddress(purchase.getBuyerAddress())
      .sellerId(purchase.getSellerId())
      .status(purchase.getStatus())
      .statusDescription(purchase.getStatus().getDescription())
      .createdAt(purchase.getCreatedAt())
      .success(true)
      .message("구매가 성공적으로 완료되었습니다")
      .build();
  }

  public static PurchaseCreateResponse error(String message) {
    return PurchaseCreateResponse.builder()
      .success(false)
      .message(message)
      .build();
  }
}
