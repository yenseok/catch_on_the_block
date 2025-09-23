package com.cob.twenty.global.controller;

import com.cob.twenty.global.service.Web3Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blockchain")
public class Web3Controller {

	@Autowired
	private Web3Service web3Service;

	@GetMapping("/status")
	public ResponseEntity<Map<String, Object>> getBlockchainStatus() {
		try {
			Map<String, Object> response = new HashMap<>();
			response.put("status", "connected");
			response.put("blockchainInfo", web3Service.getBlockchainInfo());
			return ResponseEntity.ok(response);
		} catch (IOException e) {
			Map<String, Object> errorResponse = new HashMap<>();
			errorResponse.put("status", "error");
			errorResponse.put("message", e.getMessage());
			return ResponseEntity.status(500).body(errorResponse);
		}
	}

	@GetMapping("/block/current")
	public ResponseEntity<Map<String, Object>> getCurrentBlock() {
		try {
			BigInteger blockNumber = web3Service.getCurrentBlockNumber();
			Map<String, Object> response = new HashMap<>();
			response.put("blockNumber", blockNumber);
			return ResponseEntity.ok(response);
		} catch (IOException e) {
			Map<String, Object> errorResponse = new HashMap<>();
			errorResponse.put("error", e.getMessage());
			return ResponseEntity.status(500).body(errorResponse);
		}
	}

	@GetMapping("/accounts")
	public ResponseEntity<Map<String, Object>> getAccounts() {
		try {
			List<String> accounts = web3Service.getAccounts();
			Map<String, Object> response = new HashMap<>();
			response.put("accounts", accounts);
			response.put("count", accounts.size());
			return ResponseEntity.ok(response);
		} catch (IOException e) {
			Map<String, Object> errorResponse = new HashMap<>();
			errorResponse.put("error", e.getMessage());
			return ResponseEntity.status(500).body(errorResponse);
		}
	}
}