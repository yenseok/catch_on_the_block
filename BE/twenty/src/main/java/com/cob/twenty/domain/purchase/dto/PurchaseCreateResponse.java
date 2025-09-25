package com.cob.twenty.domain.purchase.dto;


import com.cob.twenty.domain.purchase.entity.Purchase;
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
  private Long sellerId;
  private LocalDateTime createdAt;


  public static PurchaseCreateResponse toDto(Purchase purchase, String itemName, BigInteger price) {
    return PurchaseCreateResponse.builder()
      .id(purchase.getId())
      .itemId(purchase.getItemId())
      .itemName(itemName)
      .price(purchase.getPrice())
      .buyerId(purchase.getBuyerId())
      .sellerId(purchase.getSellerId())
      .createdAt(purchase.getCreatedAt())
      .build();
  }

}
