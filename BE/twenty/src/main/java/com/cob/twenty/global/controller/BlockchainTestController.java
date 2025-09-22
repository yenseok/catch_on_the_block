package com.cob.twenty.global.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.web3j.protocol.Web3j;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/test")
public class BlockchainTestController {

	@Value("${spring.web3j.client-address:}")
	private String web3jUrl;

	@GetMapping("/blockchain-config")
	public ResponseEntity<Map<String, String>> getBlockchainConfig() {
		Map<String, String> config = new HashMap<>();
		config.put("web3j-url", web3jUrl);
		config.put("status", "configured");
		return ResponseEntity.ok(config);
	}

	@Autowired(required = false)
	private Web3j web3j;

	@GetMapping("/blockchain-connection")
	public ResponseEntity<Map<String, Object>> testBlockchainConnection() {
		Map<String, Object> result = new HashMap<>();

		if (web3j == null) {
			result.put("status", "ERROR");
			result.put("message", "Web3j not configured");
			return ResponseEntity.status(500).body(result);
		}

		try {
			var clientVersion = web3j.web3ClientVersion().send();
			result.put("status", "SUCCESS");
			result.put("clientVersion", clientVersion.getWeb3ClientVersion());
			result.put("url", "http://172.30.1.22:8545");
			return ResponseEntity.ok(result);
		} catch (Exception e) {
			result.put("status", "ERROR");
			result.put("message", e.getMessage());
			return ResponseEntity.status(503).body(result);
		}
	}
}