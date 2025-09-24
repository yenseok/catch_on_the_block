package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.config.blockchain.AdminConfig;
import com.cob.twenty.config.blockchain.ContractAddresses;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.Type;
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
public class TokenServiceImpl implements TokenService {

  private final Web3j web3j;
  private final ContractAddresses contractAddresses;
  private final Credentials adminCredentials;
  private final ContractGasProvider gasProvider;

  @Override
  public BigInteger getBalance(String address) throws
    Exception {
    Function function = new Function(
      "balanceOf",
      Arrays.asList(new Address(address)),
      Arrays.asList(new TypeReference<Uint256>() {})
    );

    String encodedFunction =
      FunctionEncoder.encode(function);

    EthCall response = web3j.ethCall(
      Transaction.createEthCallTransaction(
        null,
        contractAddresses.getToken().getAddress(),
        encodedFunction
      ),
      DefaultBlockParameterName.LATEST
    ).send();

    List<Type> result = FunctionReturnDecoder.decode(
      response.getValue(),
      function.getOutputParameters()
    );

    return (BigInteger) result.get(0).getValue();
  }

  @Override
  public TransactionReceipt transfer(String from, String
    to, BigInteger amount) throws Exception {
    Credentials credentials =
      from.equals(adminCredentials.getAddress())
        ? adminCredentials
        : Credentials.create(from); // 실제로는 사용자 개인키 관리 필요

    Function function = new Function(
      "transfer",
      Arrays.asList(
        new Address(to),
        new Uint256(amount)
      ),
      Collections.emptyList()
    );

    return executeTransaction(
      contractAddresses.getToken().getAddress(),
      function,
      credentials
    );
  }

  @Override
  public TransactionReceipt approve(String owner, String
    spender, BigInteger amount) throws Exception {
    Credentials credentials =
      owner.equals(adminCredentials.getAddress())
        ? adminCredentials
        : Credentials.create(owner); // 실제로는 사용자 개인키 관리 필요

    Function function = new Function(
      "approve",
      Arrays.asList(
        new Address(spender),
        new Uint256(amount)
      ),
      Collections.emptyList()
    );

    return executeTransaction(
      contractAddresses.getToken().getAddress(),
      function,
      credentials
    );
  }

  @Override
  public BigInteger getAllowance(String owner, String
    spender) throws Exception {
    Function function = new Function(
      "allowance",
      Arrays.asList(
        new Address(owner),
        new Address(spender)
      ),
      Arrays.asList(new TypeReference<Uint256>() {})
    );

    String encodedFunction =
      FunctionEncoder.encode(function);

    EthCall response = web3j.ethCall(
      Transaction.createEthCallTransaction(
        null,
        contractAddresses.getToken().getAddress(),
        encodedFunction
      ),
      DefaultBlockParameterName.LATEST
    ).send();

    List<Type> result = FunctionReturnDecoder.decode(
      response.getValue(),
      function.getOutputParameters()
    );

    return (BigInteger) result.get(0).getValue();
  }

  @Override
  public TransactionReceipt mint(String to, BigInteger
    amount) throws Exception {
    Function function = new Function(
      "mint",
      Arrays.asList(
        new Address(to),
        new Uint256(amount)
      ),
      Collections.emptyList()
    );

    return executeTransaction(
      contractAddresses.getToken().getAddress(),
      function,
      adminCredentials
    );
  }

  private TransactionReceipt executeTransaction(String
                                                  contractAddress, Function function, Credentials credentials)
    throws Exception {
    String encodedFunction =
      FunctionEncoder.encode(function);

    EthGetTransactionCount txCount =
      web3j.ethGetTransactionCount(
        credentials.getAddress(),
        DefaultBlockParameterName.LATEST
      ).send();

    RawTransaction rawTransaction =
      RawTransaction.createTransaction(
        txCount.getTransactionCount(),
        gasProvider.getGasPrice(),
        gasProvider.getGasLimit(),
        contractAddress,
        encodedFunction
      );

    byte[] signedMessage =
      TransactionEncoder.signMessage(rawTransaction, credentials);
    String hexValue =
      Numeric.toHexString(signedMessage);

    EthSendTransaction txResponse =
      web3j.ethSendRawTransaction(hexValue).send();
    String txHash = txResponse.getTransactionHash();

    if (txResponse.hasError()) {
      throw new RuntimeException("Transaction failed: " + txResponse.getError().getMessage());
    }

    return waitForReceipt(txHash);
  }

  private TransactionReceipt waitForReceipt(String txHash)
    throws Exception {
    log.info("Waiting for transaction receipt: {}",
      txHash);

    for (int i = 0; i < 30; i++) {
      Optional<TransactionReceipt> receipt =
        web3j.ethGetTransactionReceipt(txHash)
          .send()
          .getTransactionReceipt();

      if (receipt.isPresent()) {
        log.info("Transaction confirmed: {}",
          txHash);
        return receipt.get();
      }
      Thread.sleep(1000);
    }

    throw new RuntimeException("Transaction receipt not received within 30 seconds: " + txHash);
  }
}
