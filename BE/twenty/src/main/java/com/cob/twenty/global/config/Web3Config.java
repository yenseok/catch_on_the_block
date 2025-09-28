package com.cob.twenty.global.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;
import org.web3j.tx.RawTransactionManager;
import org.web3j.tx.TransactionManager;

@Slf4j
@Configuration
public class Web3Config {

    @Value("${spring.web3j.client-address}")
    private String rpcUrl;

    @Value("${BLOCKCHAIN_ADMIN_PRIVATE_KEY:}")
    private String adminPrivateKey;

    @Value("${BLOCKCHAIN_CHAIN_ID:5777}")
    private long chainId;

    @Bean
    public Web3j web3j() {
        if (rpcUrl == null || rpcUrl.isBlank()) {
            throw new IllegalStateException("spring.web3j.client-address 가 비어 있습니다.");
        }
        log.info("[Web3] RPC URL = {}", rpcUrl);
        return Web3j.build(new HttpService(rpcUrl));
    }

    @Bean
    public Credentials credentials() {
        if (adminPrivateKey == null || adminPrivateKey.isBlank()) {
            log.warn("[Web3] BLOCKCHAIN_ADMIN_PRIVATE_KEY 가 비어 있습니다. (read-only 호출만 가능)");
        }
        return Credentials.create(adminPrivateKey.isBlank() ? "0x00" : adminPrivateKey);
    }

    // 🔴 기존 이름(transactionManager) 대신 별도 이름으로 등록
    @Bean(name = "web3TxManager")
    public TransactionManager web3TxManager(Web3j web3j, Credentials credentials) {
        return new RawTransactionManager(web3j, credentials, chainId);
    }
}
