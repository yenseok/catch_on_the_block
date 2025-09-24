package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.config.blockchain.ContractAddresses;
import com.cob.twenty.domain.blockchain.dto.BlockchainTransaction;
import com.cob.twenty.domain.purchase.entity.PurchaseState;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.web3j.abi.FunctionEncoder;
import org.web3j.abi.FunctionReturnDecoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Address;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.Type;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.abi.datatypes.generated.Uint8;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameterName;
import org.web3j.protocol.core.methods.request.Transaction;
import org.web3j.protocol.core.methods.response.EthCall;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EscrowServiceImpl implements EscrowService {

  private final Web3j web3j;
  private final ContractAddresses contractAddresses;

  @Override
  public BlockchainTransaction getTransaction(BigInteger
                                                transactionId) throws Exception {
    Function function = new Function(
      "getTransaction",
      Arrays.asList(new Uint256(transactionId)),
      Arrays.asList(
        new TypeReference<Uint256>() {},  // itemId
        new TypeReference<Address>() {},  // buyer
        new TypeReference<Address>() {},  // seller
        new TypeReference<Uint256>() {},  // amount
        new TypeReference<Uint8>() {},    // status
        new TypeReference<Uint256>() {},  // createdAt
        new TypeReference<Uint256>() {}   // completedAt
      )
    );

    String encodedFunction = FunctionEncoder.encode(function);

    EthCall response = web3j.ethCall(
      Transaction.createEthCallTransaction(
        null,
        contractAddresses.getEscrow().getAddress(),
        encodedFunction
      ),
      DefaultBlockParameterName.LATEST
    ).send();

    List<Type> result = FunctionReturnDecoder.decode(
      response.getValue(),
      function.getOutputParameters()
    );

    return BlockchainTransaction.builder()
      .itemId((BigInteger) result.get(0).getValue())
      .buyer((String) result.get(1).getValue())
      .seller((String) result.get(2).getValue())
      .amount((BigInteger) result.get(3).getValue())
      .status(PurchaseState.fromBlockchainStatus(((BigInteger)
        result.get(4).getValue()).intValue()))
      .createdAt((BigInteger) result.get(5).getValue())
      .completedAt((BigInteger) result.get(6).getValue())
      .build();
  }
}
