package com.cob.twenty.domain.market.dto;

import com.cob.twenty.domain.market.entity.Item;
import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ItemResponse {

  private Long id;
  private String name;
  private String explanation;
  private Boolean available;
  private Long sellerId;
  private LocalDateTime registeredAt;
  private Long salesCount;
  private String modelFileUrl;
  private String modelFileFormat;

  public static ItemResponse toDto(Item item) {
    return ItemResponse.builder()
        .id(item.getId())
        .name(item.getName())
        .explanation(item.getExplanation())
        .available(item.getAvailable())
        .sellerId(item.getSellerId())
        .registeredAt(item.getRegisteredAt())
        .salesCount(item.getSalesCount())
        .modelFileUrl(item.getModelFileUrl())
        .modelFileFormat(item.getModelFileFormat())
        .build();

  }
}
