package com.cob.twenty.global.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.EthBlockNumber;
import org.web3j.protocol.core.methods.response.Web3ClientVersion;
import org.web3j.protocol.core.methods.response.EthGasPrice;
import org.web3j.protocol.core.methods.response.EthAccounts;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class Web3Service {

	private static final Logger logger = LoggerFactory.getLogger(Web3Service.class);

	@Autowired
	private Web3j web3j;

	@PostConstruct
	public void init() {
		try {
			// 블록체인 연결 확인
			Web3ClientVersion web3ClientVersion = web3j.web3ClientVersion().send();
			String clientVersion = web3ClientVersion.getWeb3ClientVersion();
			logger.info("Connected to Ethereum client version: {}", clientVersion);

			// 현재 블록 번호 확인
			EthBlockNumber ethBlockNumber = web3j.ethBlockNumber().send();
			BigInteger blockNumber = ethBlockNumber.getBlockNumber();
			logger.info("Current block number: {}", blockNumber);

			// 가스 가격 확인
			EthGasPrice ethGasPrice = web3j.ethGasPrice().send();
			BigInteger gasPrice = ethGasPrice.getGasPrice();
			logger.info("Current gas price: {} wei", gasPrice);

		} catch (IOException e) {
			logger.error("Failed to connect to blockchain: {}", e.getMessage());
		}
	}

	public Map<String, Object> getBlockchainInfo() throws IOException {
		Map<String, Object> info = new HashMap<>();

		// 클라이언트 버전
		Web3ClientVersion web3ClientVersion = web3j.web3ClientVersion().send();
		info.put("clientVersion", web3ClientVersion.getWeb3ClientVersion());

		// 현재 블록 번호
		EthBlockNumber ethBlockNumber = web3j.ethBlockNumber().send();
		info.put("blockNumber", ethBlockNumber.getBlockNumber());

		// 가스 가격
		EthGasPrice ethGasPrice = web3j.ethGasPrice().send();
		info.put("gasPrice", ethGasPrice.getGasPrice());

		// 계정 목록
		EthAccounts ethAccounts = web3j.ethAccounts().send();
		List<String> accounts = ethAccounts.getAccounts();
		info.put("accounts", accounts);
		info.put("accountCount", accounts.size());

		return info;
	}

	public BigInteger getCurrentBlockNumber() throws IOException {
		EthBlockNumber ethBlockNumber = web3j.ethBlockNumber().send();
		return ethBlockNumber.getBlockNumber();
	}

	public List<String> getAccounts() throws IOException {
		EthAccounts ethAccounts = web3j.ethAccounts().send();
		return ethAccounts.getAccounts();
	}
}