package com.cob.twenty.domain.blockchain.util;

import org.springframework.stereotype.Component;
import org.web3j.utils.Convert;

import java.math.BigDecimal;
import java.math.BigInteger;

@Component
public class Web3jUtils {

  private static final BigDecimal WEI_PER_CTB = new BigDecimal("1000000000000000000"); // 10^18

  public BigInteger ctbToWei(String ctb){
    return Convert.toWei(ctb, Convert.Unit.ETHER).toBigInteger();
  }

  public BigInteger ctbToWei(BigDecimal ctb){
    return ctb.multiply(WEI_PER_CTB).toBigInteger();
  }

  public String weiToCTB(BigInteger wei){
    return Convert.fromWei(new BigDecimal(wei), Convert.Unit.ETHER).toString();
  }

  public BigDecimal weiToCTBDecimal(BigInteger wei){
    return new BigDecimal(wei).divide(WEI_PER_CTB);
  }

  public BigInteger parsePrice(String priceStr){
    try {
      BigDecimal price = new BigDecimal(priceStr);
      return ctbToWei(price);
    } catch (NumberFormatException e){
      throw new IllegalArgumentException("Invalid price format: " + priceStr);
    }
  }
}
