package com.cob.twenty.global.controller;

import com.cob.twenty.global.service.Web3Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.response.EthGetCode;
import org.web3j.protocol.core.methods.response.EthCall;
import org.web3j.protocol.core.methods.request.Transaction;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.Utf8String;

import java.util.Arrays;
import java.util.List;

import java.io.IOException;
import java.math.BigInteger;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/blockchain")
public class Web3Controller {

  @Autowired
  private Web3Service web3Service;

  @Autowired
  private Web3j web3j;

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


  //스마트컨트랙트 테스트
  @GetMapping("/test/token-info")
  public ResponseEntity<Map<String, Object>> getTokenInfo() {
    try {
      // 토큰 컨트랙트 주소
      String tokenAddress = "0x714FdC43E2810b7e010721dD2EC9612A859C96CA";

      Map<String, Object> response = new HashMap<>();

      // 컨트랙트 코드 존재 확인
      EthGetCode code = web3j.ethGetCode(tokenAddress, DefaultBlockParameterName.LATEST).send();
      boolean contractExists = !code.getCode().equals("0x");

      response.put("contractAddress", tokenAddress);
      response.put("contractExists", contractExists);
      response.put("contractCode", code.getCode().substring(0, Math.min(100, code.getCode().length())) + "...");

      return ResponseEntity.ok(response);
    } catch (Exception e) {
      Map<String, Object> error = new HashMap<>();
      error.put("error", e.getMessage());
      return ResponseEntity.status(500).body(error);
    }
  }
}
