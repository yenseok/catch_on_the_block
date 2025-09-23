package com.cob.twenty.config.blockchain;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.tx.gas.StaticGasProvider;

import java.math.BigInteger;

@Configuration
public class Web3jConfig {

  @Bean
  public Web3j web3j(BlockchainConfig config) {
    return Web3j.build(new HttpService(config.getRpcUrl()));
  }

  @Bean
  public Credentials adminCredentials(AdminConfig config) {
    return Credentials.create(config.getPrivateKey());
  }

  @Bean
  public ContractGasProvider gasProvider(BlockchainConfig config) {
    return new StaticGasProvider(
      BigInteger.valueOf(config.getGas().getPrice()),
      BigInteger.valueOf(config.getGas().getLimit())
    );
  }
}
