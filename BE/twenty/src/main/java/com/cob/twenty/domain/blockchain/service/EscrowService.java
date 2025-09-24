package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.blockchain.dto.BlockchainTransaction;

import java.math.BigInteger;

public interface EscrowService {
  BlockchainTransaction getTransaction(BigInteger transactionId) throws Exception;
}
