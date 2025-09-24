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
  private String modelFileUrl;
  private LocalDateTime purchasedAt;

  public static MarketInventoryResponse toDto(MarketInventory marketInventory){
    return MarketInventoryResponse.builder()
      .id(marketInventory.getId())
      .itemId(marketInventory.getItemId())
      .itemName(marketInventory.getItem().getName())
      .modelFileUrl(marketInventory.getItem().getModelFileUrl())
      .purchasedAt(marketInventory.getPurchasedAt())
      .build();
  }
}
