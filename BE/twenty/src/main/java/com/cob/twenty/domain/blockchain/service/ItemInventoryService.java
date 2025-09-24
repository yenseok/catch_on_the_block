package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.blockchain.dto.BlockchainItem;
import
  org.web3j.protocol.core.methods.response.TransactionReceipt;

import java.math.BigInteger;

public interface ItemInventoryService {
  BlockchainItem getItem(BigInteger itemId) throws
    Exception;
  TransactionReceipt registerItem(String name, String
                                    explanation, BigInteger price,
                                  String glbFileHash, String
                                    imageUrl, String sellerAddress) throws Exception;
  TransactionReceipt purchaseItem(BigInteger itemId,
                                  String buyerAddress) throws Exception;
  TransactionReceipt completeTransaction(BigInteger
                                           transactionId) throws Exception;
  TransactionReceipt refundTransaction(BigInteger
                                         transactionId, BigInteger itemId) throws Exception;
}
