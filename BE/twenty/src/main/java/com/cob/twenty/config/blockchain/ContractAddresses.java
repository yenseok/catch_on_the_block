package com.cob.twenty.config.blockchain;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "contracts")
@Data
public class ContractAddresses {
  private Contract token;
  private Contract inventory;
  private Contract escrow;

  @Data
  public static class Contract {
    private String address;
  }
}
