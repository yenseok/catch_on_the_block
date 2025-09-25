package com.cob.twenty.domain.marketInventory.dto;

import com.cob.twenty.domain.marketInventory.entity.MarketInventory;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class MarketInventoryResponse {
  private Long id;
  private Long itemId;
  private String itemName;
  private String itemExplanation;
  private String modelFileUrl;
  private Long sellerId;
  private LocalDateTime purchasedAt;

  public static MarketInventoryResponse toDto(MarketInventory marketInventory){
    return MarketInventoryResponse.builder()
      .id(marketInventory.getId())
      .itemId(marketInventory.getItemId())
      .itemName(marketInventory.getItem().getName())
      .itemExplanation(marketInventory.getItem().getExplanation())
      .modelFileUrl(marketInventory.getItem().getModelFileUrl())
      .sellerId(marketInventory.getUserId())
      .purchasedAt(marketInventory.getPurchasedAt())
      .build();
  }
}
