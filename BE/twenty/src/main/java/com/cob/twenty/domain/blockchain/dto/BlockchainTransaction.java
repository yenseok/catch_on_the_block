package com.cob.twenty.domain.blockchain.dto;

import com.cob.twenty.domain.purchase.entity.PurchaseState;
import lombok.Builder;
import lombok.Data;

import java.math.BigInteger;

@Data
@Builder
public class BlockchainTransaction {
  private BigInteger itemId;
  private String buyer;
  private String seller;
  private BigInteger amount;
  private PurchaseState status;
  private BigInteger createdAt;
  private BigInteger completedAt;
  private String completionTxHash;

  public static PurchaseState mapBlockchainStatus(BigInteger status){
    return PurchaseState.fromBlockchainStatus(status.intValue());
  }
}
