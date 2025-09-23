package com.cob.twenty.domain.blockchain.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigInteger;

@Data
@Builder
public class BlockchainItem {
  private String name;
  private String explanation;
  private BigInteger price;
  private Boolean available;
  private String seller;
  private BigInteger registeredAt;
  private BigInteger updatedAt;
  private BigInteger salesCount;
  private String glbFileHash;
  private String imageUrl;
}

