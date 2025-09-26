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
import org.web3j.tuples.generated.Tuple10;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Web3j로 생성된 ItemInventory 스마트컨트랙트 래퍼 클래스
 */
public class ItemInventoryContract extends Contract {

    public static final String BINARY = "0x"; // 실제 배포시 컨트랙트 바이트코드

    public static final String FUNC_REGISTERITEM = "registerItem";
    public static final String FUNC_UPDATEITEM = "updateItem";
    public static final String FUNC_PURCHASEITEM = "purchaseItem";
    public static final String FUNC_COMPLETETRANSACTION = "completeTransaction";
    public static final String FUNC_REFUNDTRANSACTION = "refundTransaction";
    public static final String FUNC_ITEMS = "items";
    public static final String FUNC_SETESCROWADDRESS = "setEscrowAddress";

    public static final Event ITEMREGISTERED_EVENT = new Event("ItemRegistered",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // itemId
                new TypeReference<Address>(true) {},  // seller
                new TypeReference<Utf8String>() {},   // name
                new TypeReference<Utf8String>() {},   // explanation
                new TypeReference<Uint256>() {},      // price
                new TypeReference<Utf8String>() {},   // glbFileHash
                new TypeReference<Utf8String>() {},   // imageUrl
                new TypeReference<Uint256>() {}       // registeredAt
            )
    );

    public static final Event ITEMPURCHASED_EVENT = new Event("ItemPurchased",
            Arrays.asList(
                new TypeReference<Uint256>(true) {},  // itemId
                new TypeReference<Address>(true) {},  // buyer
                new TypeReference<Address>(true) {},  // seller
                new TypeReference<Uint256>() {},      // transactionId
                new TypeReference<Uint256>() {}       // price
            )
    );

    protected ItemInventoryContract(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, credentials, contractGasProvider);
    }

    protected ItemInventoryContract(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, transactionManager, contractGasProvider);
    }

    /**
     * 아이템 등록
     */
    public RemoteCall<TransactionReceipt> registerItem(
            String name,
            String explanation,
            BigInteger price,
            String glbFileHash,
            String imageUrl) {

        final Function function = new Function(
                FUNC_REGISTERITEM,
                Arrays.asList(
                    new Utf8String(name),
                    new Utf8String(explanation),
                    new Uint256(price),
                    new Utf8String(glbFileHash),
                    new Utf8String(imageUrl)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 아이템 수정
     */
    public RemoteCall<TransactionReceipt> updateItem(
            BigInteger itemId,
            String name,
            String explanation,
            BigInteger price,
            Boolean available) {

        final Function function = new Function(
                FUNC_UPDATEITEM,
                Arrays.asList(
                    new Uint256(itemId),
                    new Utf8String(name),
                    new Utf8String(explanation),
                    new Uint256(price),
                    new Bool(available)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 아이템 구매
     */
    public RemoteCall<TransactionReceipt> purchaseItem(BigInteger itemId) {
        final Function function = new Function(
                FUNC_PURCHASEITEM,
                Arrays.asList(new Uint256(itemId)),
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
    public RemoteCall<TransactionReceipt> refundTransaction(BigInteger transactionId, BigInteger itemId) {
        final Function function = new Function(
                FUNC_REFUNDTRANSACTION,
                Arrays.asList(
                    new Uint256(transactionId),
                    new Uint256(itemId)
                ),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 아이템 정보 조회
     */
    public RemoteCall<Tuple10<String, String, BigInteger, Boolean, String, BigInteger, BigInteger, BigInteger, String, String>> items(BigInteger itemId) {
        final Function function = new Function(FUNC_ITEMS,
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
        return new RemoteCall<>(() -> {
            List<Type> results = executeCallMultipleValueReturn(function);
            return new Tuple10<>(
                (String) results.get(0).getValue(),
                (String) results.get(1).getValue(),
                (BigInteger) results.get(2).getValue(),
                (Boolean) results.get(3).getValue(),
                ((Address) results.get(4)).getValue(),
                (BigInteger) results.get(5).getValue(),
                (BigInteger) results.get(6).getValue(),
                (BigInteger) results.get(7).getValue(),
                (String) results.get(8).getValue(),
                (String) results.get(9).getValue()
            );
        });
    }

    /**
     * 에스크로 주소 설정
     */
    public RemoteCall<TransactionReceipt> setEscrowAddress(String escrowAddress) {
        final Function function = new Function(
                FUNC_SETESCROWADDRESS,
                Arrays.asList(new Address(escrowAddress)),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    /**
     * 컨트랙트 로드
     */
    public static ItemInventoryContract load(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return new ItemInventoryContract(contractAddress, web3j, credentials, contractGasProvider);
    }

    /**
     * 컨트랙트 로드 (TransactionManager 사용)
     */
    public static ItemInventoryContract load(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return new ItemInventoryContract(contractAddress, web3j, transactionManager, contractGasProvider);
    }
}