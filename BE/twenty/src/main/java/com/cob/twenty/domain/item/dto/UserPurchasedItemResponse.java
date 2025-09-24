package com.cob.twenty.domain.item.dto;

import com.cob.twenty.domain.item.entity.UserPurchasedItem;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class UserPurchasedItemResponse {
  private Long id;
  private Long itemId;
  private String itemName;
  private String modelFileUrl;
  private LocalDateTime purchasedAt;

  public static UserPurchasedItemResponse toDto(UserPurchasedItem userPurchasedItem){
    return UserPurchasedItemResponse.builder()
      .id(userPurchasedItem.getId())
      .itemId(userPurchasedItem.getItemId())
      .itemName(userPurchasedItem.getItem().getName())
      .modelFileUrl(userPurchasedItem.getItem().getModelFileUrl())
      .purchasedAt(userPurchasedItem.getPurchasedAt())
      .build();
  }
}
