package com.cob.twenty.domain.blockchain.contract;

import org.web3j.abi.EventEncoder;
import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.*;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.DefaultBlockParameter;
import org.web3j.protocol.core.RemoteCall;
import org.web3j.protocol.core.methods.request.EthFilter;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.Contract;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;
import org.web3j.tuples.generated.Tuple7;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Web3j로 생성된 Escrow 스마트컨트랙트 래퍼 클래스
 */
public class EscrowContract extends Contract {

    public static final String BINARY = "0x"; // 실제 배포시 컨트랙트 바이트코드

    public static final String FUNC_CREATETRANSACTION = "createTransaction";
    public static final String FUNC_COMPLETETRANSACTION = "completeTransaction";
    public static final String FUNC_REFUNDTRANSACTION = "refundTransaction";
    public static final String FUNC_TRANSACTIONS = "transactions";
    public static final String FUNC_GETTRANSACTIONSTATUS = "getTransactionStatus";

    public static final Event TRANSACTIONCREATED_EVENT = new Event("TransactionCreated",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // transactionId
                new TypeReference<Address>(true) {},  // buyer
                new TypeReference<Address>(true) {},  // seller
                new TypeReference<Uint256>() {},      // amount
                new TypeReference<Uint256>() {}       // itemId
            )
    );

    public static final Event TRANSACTIONCOMPLETED_EVENT = new Event("TransactionCompleted",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // transactionId
                new TypeReference<Address>(true) {},  // buyer
                new TypeReference<Address>(true) {}   // seller
            )
    );

    public static final Event TRANSACTIONREFUNDED_EVENT = new Event("TransactionRefunded",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // transactionId
                new TypeReference<Address>(true) {},  // buyer
                new TypeReference<Address>(true) {}   // seller
            )
    );

    protected EscrowContract(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, credentials, contractGasProvider);
    }

    protected EscrowContract(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, transactionManager, contractGasProvider);
    }

    /**
     * 에스크로 거래 생성
     */
    public RemoteCall<TransactionReceipt> createTransaction(
            String buyer,
            String seller,
            BigInteger amount,
            BigInteger itemId) {

        final Function function = new Function(
                FUNC_CREATETRANSACTION,
                Arrays.asList(
                    new Address(buyer),
                    new Address(seller),
                    new Uint256(amount),
                    new Uint256(itemId)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 거래 완료
     */
    public RemoteCall<TransactionReceipt> completeTransaction(BigInteger transactionId) {
        final Function function = new Function(
                FUNC_COMPLETETRANSACTION,
                Arrays.asList(new Uint256(transactionId)),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 거래 환불
     */
    public RemoteCall<TransactionReceipt> refundTransaction(BigInteger transactionId) {
        final Function function = new Function(
                FUNC_REFUNDTRANSACTION,
                Arrays.asList(new Uint256(transactionId)),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 거래 정보 조회
     */
    public RemoteCall<Tuple7<String, String, BigInteger, BigInteger, BigInteger, BigInteger, BigInteger>> transactions(BigInteger transactionId) {
        final Function function = new Function(FUNC_TRANSACTIONS,
                Arrays.asList(new Uint256(transactionId)),
                Arrays.asList(
                    new TypeReference<Address>() {},     // buyer
                    new TypeReference<Address>() {},     // seller
                    new TypeReference<Uint256>() {},     // amount
                    new TypeReference<Uint256>() {},     // itemId
                    new TypeReference<Uint256>() {},     // createdAt
                    new TypeReference<Uint256>() {},     // completedAt
                    new TypeReference<Uint256>() {}      // status (0: pending, 1: completed, 2: refunded)
                )
        );
        return new RemoteCall<>(() -> {
            List<Type> results = executeCallSingleValueReturn(function, List.class);
            return new Tuple7<>(
                (String) results.get(0).getValue(),
                (String) results.get(1).getValue(),
                (BigInteger) results.get(2).getValue(),
                (BigInteger) results.get(3).getValue(),
                (BigInteger) results.get(4).getValue(),
                (BigInteger) results.get(5).getValue(),
                (BigInteger) results.get(6).getValue()
            );
        });
    }

    /**
     * 거래 상태 조회
     */
    public RemoteCall<BigInteger> getTransactionStatus(BigInteger transactionId) {
        final Function function = new Function(FUNC_GETTRANSACTIONSTATUS,
                Arrays.asList(new Uint256(transactionId)),
                Arrays.asList(new TypeReference<Uint256>() {})
        );
        return new RemoteCall<>(() -> executeCallSingleValueReturn(function, BigInteger.class));
    }

    /**
     * 컨트랙트 로드
     */
    public static EscrowContract load(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return new EscrowContract(contractAddress, web3j, credentials, contractGasProvider);
    }

    /**
     * 컨트랙트 로드 (TransactionManager 사용)
     */
    public static EscrowContract load(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return new EscrowContract(contractAddress, web3j, transactionManager, contractGasProvider);
    }
}