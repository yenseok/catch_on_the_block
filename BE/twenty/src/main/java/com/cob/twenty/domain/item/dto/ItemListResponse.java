package com.cob.twenty.domain.item.dto;

import com.cob.twenty.domain.item.entity.Item;
import java.math.BigInteger;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ItemListResponse {

  private Long id;
  private String name;
  private BigInteger price;
  private Boolean available;
  private Long sellerId;
  private String sellerName;
  private LocalDateTime registeredAt;
  private Long salesCount;
  private String modelFileUrl;

  public static ItemListResponse toDto(Item item, String sellerName) {
    return ItemListResponse.builder()
        .id(item.getId())
        .name(item.getName())
        .price(item.getPrice())
        .available(item.getAvailable())
        .sellerId(item.getSellerId())
        .sellerName(sellerName)
        .registeredAt(item.getRegisteredAt())
        .salesCount(item.getSalesCount())
        .modelFileUrl(item.getModelFileUrl())
        .build();
  }
}