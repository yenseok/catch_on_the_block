package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.config.blockchain.ContractAddresses;
import com.cob.twenty.domain.blockchain.dto.BlockchainItem;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.*;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.crypto.RawTransaction;
import org.web3j.crypto.TransactionEncoder;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.request.Transaction;
import org.web3j.protocol.core.methods.response.*;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.utils.Numeric;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class ItemInventoryServiceImpl implements ItemInventoryService {

  private final Web3j web3j;
  private final ContractAddresses contractAddresses;
  private final Credentials adminCredentials;
  private final ContractGasProvider gasProvider;

  @Override
  public BlockchainItem getItem(BigInteger itemId) throws Exception {
    Function function = new Function(
      "items",
      Arrays.asList(new Uint256(itemId)),
      Arrays.asList(
        new TypeReference<Utf8String>() {},  // name
        new TypeReference<Utf8String>() {},  // explanation
        new TypeReference<Uint256>() {},     // price
        new TypeReference<Bool>() {},        // available
        new TypeReference<Address>() {},     // seller
        new TypeReference<Uint256>() {},     // registeredAt
        new TypeReference<Uint256>() {},     // updatedAt
        new TypeReference<Uint256>() {},     // salesCount
        new TypeReference<Utf8String>() {},  // glbFileHash
        new TypeReference<Utf8String>() {}   // imageUrl
      )
    );

    String encodedFunction = FunctionEncoder.encode(function);

    EthCall response = web3j.ethCall(
      Transaction.createEthCallTransaction(
        null,
        contractAddresses.getInventory().getAddress(),
        encodedFunction
      ),
      DefaultBlockParameterName.LATEST
    ).send();

    List<Type> result = FunctionReturnDecoder.decode(
      response.getValue(),
      function.getOutputParameters()
    );

    return BlockchainItem.builder()
      .name((String) result.get(0).getValue())
      .explanation((String) result.get(1).getValue())
      .price((BigInteger) result.get(2).getValue())
      .available((Boolean) result.get(3).getValue())
      .seller((String) result.get(4).getValue())
      .registeredAt((BigInteger) result.get(5).getValue())
      .updatedAt((BigInteger) result.get(6).getValue())
      .salesCount((BigInteger) result.get(7).getValue())
      .glbFileHash((String) result.get(8).getValue())
      .imageUrl((String) result.get(9).getValue())
      .build();
  }

  @Override
  public TransactionReceipt registerItem(String name, String
                                           explanation, BigInteger price,
                                         String glbFileHash, String
                                           imageUrl, String sellerAddress) throws Exception {
    Credentials sellerCredentials =
      sellerAddress.equals(adminCredentials.getAddress())
        ? adminCredentials
        : Credentials.create(sellerAddress); // 실제로는 사용자 개인키 관리 필요

    Function function = new Function(
      "registerItem",
      Arrays.asList(
        new Utf8String(name),
        new Utf8String(explanation),
        new Uint256(price),
        new Utf8String(glbFileHash),
        new Utf8String(imageUrl)
      ),
      Collections.emptyList()
    );

    return executeTransaction(function, sellerCredentials);
  }

  @Override
  public TransactionReceipt purchaseItem(BigInteger itemId, String
    buyerAddress) throws Exception {
    Credentials buyerCredentials =
      buyerAddress.equals(adminCredentials.getAddress())
        ? adminCredentials
        : Credentials.create(buyerAddress); // 실제로는 사용자 개인키 관리 필요

    Function function = new Function(
      "purchaseItem",
      Arrays.asList(new Uint256(itemId)),
      Collections.emptyList()
    );

    return executeTransaction(function, buyerCredentials);
  }

  @Override
  public TransactionReceipt completeTransaction(BigInteger
                                                  transactionId) throws Exception {
    Function function = new Function(
      "completeTransaction",
      Arrays.asList(new Uint256(transactionId)),
      Collections.emptyList()
    );

    return executeTransaction(function, adminCredentials);
  }

  @Override
  public TransactionReceipt refundTransaction(BigInteger
                                                transactionId, BigInteger itemId) throws Exception {
    Function function = new Function(
      "refundTransaction",
      Arrays.asList(
        new Uint256(transactionId),
        new Uint256(itemId)
      ),
      Collections.emptyList()
    );

    return executeTransaction(function, adminCredentials);
  }

  private TransactionReceipt executeTransaction(Function function,
                                                Credentials credentials) throws Exception {
    String encodedFunction = FunctionEncoder.encode(function);

    EthGetTransactionCount txCount = web3j.ethGetTransactionCount(
      credentials.getAddress(),
      DefaultBlockParameterName.LATEST
    ).send();

    RawTransaction rawTransaction =
      RawTransaction.createTransaction(
        txCount.getTransactionCount(),
        gasProvider.getGasPrice(),
        gasProvider.getGasLimit(),
        contractAddresses.getInventory().getAddress(),
        encodedFunction
      );

    byte[] signedMessage =
      TransactionEncoder.signMessage(rawTransaction, credentials);
    String hexValue = Numeric.toHexString(signedMessage);

    EthSendTransaction txResponse =
      web3j.ethSendRawTransaction(hexValue).send();
    String txHash = txResponse.getTransactionHash();

    if (txResponse.hasError()) {
      throw new RuntimeException("Transaction failed: " +
        txResponse.getError().getMessage());
    }

    return waitForReceipt(txHash);
  }

  private TransactionReceipt waitForReceipt(String txHash) throws
    Exception {
    log.info("Waiting for transaction receipt: {}", txHash);

    for (int i = 0; i < 30; i++) {
      Optional<TransactionReceipt> receipt =
        web3j.ethGetTransactionReceipt(txHash)
          .send()
          .getTransactionReceipt();

      if (receipt.isPresent()) {
        log.info("Transaction confirmed: {}", txHash);
        return receipt.get();
      }
      Thread.sleep(1000);
    }

    throw new RuntimeException("Transaction receipt not received within 30 seconds: " + txHash);
  }
}
