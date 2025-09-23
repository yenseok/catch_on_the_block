package com.cob.twenty.domain.blockchain.service;

import org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.math.BigInteger;

public interface TokenService {
  BigInteger getBalance(String address) throws Exception;
  TransactionReceipt transfer(String from, String to, BigInteger amount) throws Exception;
  TransactionReceipt approve(String owner, String spender, BigInteger amount) throws Exception;
  BigInteger getAllowance(String owner, String spender) throws Exception;
  TransactionReceipt mint(String to, BigInteger amount) throws Exception;
}
