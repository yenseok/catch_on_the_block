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
  private String sellerName;
  private Long price;
  private LocalDateTime purchasedAt;

}
