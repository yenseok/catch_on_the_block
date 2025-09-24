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
  private Long blockchainTransactionId;
  private Long itemId;
  private String itemName;
  private BigInteger price;
  private String priceInCTB; // 사용자 친화적인 표시용

  private Long buyerId;
  private String buyerAddress;
  private Long sellerId;
  private String sellerAddress;

  private PurchaseState status;
  private String statusDescription;

  private String purchaseTxHash;
  private LocalDateTime createdAt;

  private boolean success;
  private String message;

  public static PurchaseCreateResponse fromEntity(Purchase
                                                    purchase, String itemName, String priceInCTB) {
    return PurchaseCreateResponse.builder()
      .id(purchase.getId())

      .blockchainTransactionId(purchase.getBlockchainTransactionId())
      .itemId(purchase.getItemId())
      .itemName(itemName)
      .price(purchase.getPrice())
      .priceInCTB(priceInCTB)
      .buyerId(purchase.getBuyerId())
      .buyerAddress(purchase.getBuyerAddress())
      .sellerId(purchase.getSellerId())
      .sellerAddress(purchase.getSellerAddress())
      .status(purchase.getStatus())

      .statusDescription(purchase.getStatus().getDescription())
      .purchaseTxHash(purchase.getPurchaseTxHash())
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
