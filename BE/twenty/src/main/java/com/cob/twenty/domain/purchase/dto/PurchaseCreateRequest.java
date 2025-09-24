package com.cob.twenty.domain.purchase.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class PurchaseCreateRequest {

  @NotNull(message = "아이템 ID는 필수입니다.")
  private Long itemId;

  @NotNull(message = "구매자 ID는 필수입니다.")
  private Long buyerId;

  private String buyerAddress;
}
