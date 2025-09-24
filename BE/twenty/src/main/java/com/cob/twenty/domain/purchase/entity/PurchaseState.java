package com.cob.twenty.domain.purchase.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum PurchaseState {
  INITIAL("구매 요청", "구매 요청이 생성되었습니다"),
  PURCHASED("구매 완료", "아이템이 구매되었습니다"),
  PAID("결제 완료", "결제가 완료되었습니다"),
  SENT("전송 완료", "아이템이 전송되었습니다"),
  COMPLETED("거래 완료", "거래가 완료되었습니다"),
  CANCELLED("거래 취소", "거래가 취소되었습니다");

  private final String displayName;
  private final String description;

  public static PurchaseState fromBlockchainStatus(int blockchainStatus) {
    return switch (blockchainStatus) {
      case 0 -> PURCHASED;
      case 1 -> PAID;
      case 2 -> SENT;
      case 3 -> COMPLETED;
      case 4 -> CANCELLED;
      default -> throw new IllegalArgumentException("Invalid blockchain status: " + blockchainStatus);
    };
  }

  public int toBlockchainStatus() {
    return switch (this) {
      case INITIAL -> 0;
      case PURCHASED -> 0;
      case PAID -> 1;
      case SENT -> 2;
      case COMPLETED -> 3;
      case CANCELLED -> 4;
    };
  }

  public boolean isCompleted() {
    return this == COMPLETED;
  }

  public boolean isCancelled() {
    return this == CANCELLED;
  }

  public boolean canProgress() {
    return this != COMPLETED && this != CANCELLED;
  }
}
