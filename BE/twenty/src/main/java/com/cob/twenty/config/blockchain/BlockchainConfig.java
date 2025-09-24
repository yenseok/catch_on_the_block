package com.cob.twenty.config.blockchain;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "blockchain")
@Data
public class BlockchainConfig {
  private String rpcUrl;
  private Long networkId;
  private Gas gas;

  @Data
  public static class Gas {
    private Long price;
    private Long limit;
  }
}
