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

    // ✅ 프로퍼티 키를 spring.web3j.client-address 로 통일
    @Value("${spring.web3j.client-address}")
    private String rpcUrl;

    // 트랜잭션 보내는 서비스라면 필요
    @Value("${BLOCKCHAIN_ADMIN_PRIVATE_KEY:}")
    private String adminPrivateKey;

    // ganache --networkId 5777 과 맞춰주세요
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

    @Bean
    public TransactionManager transactionManager(Web3j web3j, Credentials credentials) {
        return new RawTransactionManager(web3j, credentials, chainId);
    }
}
