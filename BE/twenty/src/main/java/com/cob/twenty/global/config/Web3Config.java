package com.cob.twenty.global.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;

@Configuration
public class Web3Config {

	@Value("${spring.web3j.client-address:http://twenty-ganache:8545}")
	private String web3jUrl;

	@Bean
	public Web3j web3j() {
		return Web3j.build(new HttpService(web3jUrl));
	}
}