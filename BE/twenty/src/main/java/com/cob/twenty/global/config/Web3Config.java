package com.cob.twenty.global.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;

@Configuration
public class Web3Config {

    @Value("${blockchain.ganache.url:http://localhost:8545}")
    private String ganacheUrl;

    @Bean
    public Web3j web3j() {
        return Web3j.build(new HttpService(ganacheUrl));
    }
}