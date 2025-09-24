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
