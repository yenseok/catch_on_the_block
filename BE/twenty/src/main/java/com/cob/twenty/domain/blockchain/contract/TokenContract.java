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

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Web3j로 생성된 Token(CTB) 스마트컨트랙트 래퍼 클래스
 */
public class TokenContract extends Contract {

    public static final String BINARY = "0x"; // 실제 배포시 컨트랙트 바이트코드

    public static final String FUNC_TRANSFER = "transfer";
    public static final String FUNC_TRANSFERFROM = "transferFrom";
    public static final String FUNC_APPROVE = "approve";
    public static final String FUNC_ALLOWANCE = "allowance";
    public static final String FUNC_BALANCEOF = "balanceOf";
    public static final String FUNC_TOTALSUPPLY = "totalSupply";
    public static final String FUNC_MINT = "mint";

    public static final Event TRANSFER_EVENT = new Event("Transfer",
            Arrays.asList(
                new TypeReference<Address>(true) {},  // from
                new TypeReference<Address>(true) {},  // to
                new TypeReference<Uint256>() {}       // value
            )
    );

    public static final Event APPROVAL_EVENT = new Event("Approval",
            Arrays.asList(
                new TypeReference<Address>(true) {},  // owner
                new TypeReference<Address>(true) {},  // spender
                new TypeReference<Uint256>() {}       // value
            )
    );

    protected TokenContract(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, credentials, contractGasProvider);
    }

    protected TokenContract(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, transactionManager, contractGasProvider);
    }

    /**
     * 토큰 전송
     */
    public RemoteCall<TransactionReceipt> transfer(String to, BigInteger value) {
        final Function function = new Function(
                FUNC_TRANSFER,
                Arrays.asList(
                    new Address(to),
                    new Uint256(value)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 허가된 토큰 전송 (에스크로에서 사용)
     */
    public RemoteCall<TransactionReceipt> transferFrom(String from, String to, BigInteger value) {
        final Function function = new Function(
                FUNC_TRANSFERFROM,
                Arrays.asList(
                    new Address(from),
                    new Address(to),
                    new Uint256(value)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 토큰 사용 허가
     */
    public RemoteCall<TransactionReceipt> approve(String spender, BigInteger value) {
        final Function function = new Function(
                FUNC_APPROVE,
                Arrays.asList(
                    new Address(spender),
                    new Uint256(value)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 허가된 토큰 수량 조회
     */
    public RemoteCall<BigInteger> allowance(String owner, String spender) {
        final Function function = new Function(FUNC_ALLOWANCE,
                Arrays.asList(
                    new Address(owner),
                    new Address(spender)
                ),
                Arrays.asList(new TypeReference<Uint256>() {})
        );
        return new RemoteCall<>(() -> executeCallSingleValueReturn(function, BigInteger.class));
    }

    /**
     * 잔액 조회
     */
    public RemoteCall<BigInteger> balanceOf(String account) {
        final Function function = new Function(FUNC_BALANCEOF,
                Arrays.asList(new Address(account)),
                Arrays.asList(new TypeReference<Uint256>() {})
        );
        return new RemoteCall<>(() -> executeCallSingleValueReturn(function, BigInteger.class));
    }

    /**
     * 총 공급량 조회
     */
    public RemoteCall<BigInteger> totalSupply() {
        final Function function = new Function(FUNC_TOTALSUPPLY,
                Collections.emptyList(),
                Arrays.asList(new TypeReference<Uint256>() {})
        );
        return new RemoteCall<>(() -> executeCallSingleValueReturn(function, BigInteger.class));
    }

    /**
     * 토큰 발행 (관리자만 가능)
     */
    public RemoteCall<TransactionReceipt> mint(String to, BigInteger amount) {
        final Function function = new Function(
                FUNC_MINT,
                Arrays.asList(
                    new Address(to),
                    new Uint256(amount)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 컨트랙트 로드
     */
    public static TokenContract load(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return new TokenContract(contractAddress, web3j, credentials, contractGasProvider);
    }

    /**
     * 컨트랙트 로드 (TransactionManager 사용)
     */
    public static TokenContract load(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return new TokenContract(contractAddress, web3j, transactionManager, contractGasProvider);
    }
}