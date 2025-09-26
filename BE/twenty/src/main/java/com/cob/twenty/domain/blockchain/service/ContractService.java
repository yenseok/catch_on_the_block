package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.blockchain.contract.ItemInventoryContract;
import com.cob.twenty.domain.blockchain.contract.EscrowContract;
import com.cob.twenty.domain.blockchain.contract.TokenContract;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.gas.DefaultGasProvider;
import org.web3j.tuples.generated.Tuple10;
import org.web3j.tuples.generated.Tuple7;

import java.math.BigInteger;

@Service
@RequiredArgsConstructor
@Slf4j
public class ContractService {

    private final Web3j web3j;
    private final BlockchainService blockchainService;

    /**
     * ItemInventory 컨트랙트에 아이템 등록
     */
    public String registerItemOnBlockchain(String name, String explanation, BigInteger price, String glbFileHash, String imageUrl) {
        try {
            String contractAddress = blockchainService.getItemInventoryContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                throw new RuntimeException("ItemInventory contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            ItemInventoryContract contract = ItemInventoryContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Registering item on blockchain: name={}, price={}", name, price);

            TransactionReceipt receipt = contract.registerItem(
                name, explanation, price, glbFileHash, imageUrl
            ).send();

            log.info("Item registered on blockchain. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to register item on blockchain: name={}, error={}", name, e.getMessage(), e);
            throw new RuntimeException("Blockchain item registration failed: " + e.getMessage(), e);
        }
    }

    /**
     * ItemInventory 컨트랙트에서 아이템 구매 (에스크로 생성)
     */
    public String purchaseItemOnBlockchain(Long itemId, String buyerAddress) {
        try {
            String contractAddress = blockchainService.getItemInventoryContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                throw new RuntimeException("ItemInventory contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            ItemInventoryContract contract = ItemInventoryContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Creating blockchain purchase transaction: itemId={}, buyer={}", itemId, buyerAddress);

            // Admin이 대신 구매 거래 생성 (실제로는 구매자가 approve하고 호출해야 함)
            TransactionReceipt receipt = contract.purchaseItem(BigInteger.valueOf(itemId)).send();

            log.info("Purchase transaction created on blockchain. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to create purchase on blockchain: itemId={}, error={}", itemId, e.getMessage(), e);
            throw new RuntimeException("Blockchain purchase creation failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 거래 완료 처리
     */
    public String completeTransactionOnBlockchain(Long transactionId) {
        try {
            String escrowContractAddress = blockchainService.getEscrowContractAddress();
            if (escrowContractAddress == null || escrowContractAddress.isEmpty()) {
                throw new RuntimeException("Escrow contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            EscrowContract escrowContract = EscrowContract.load(
                escrowContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Completing transaction on blockchain: transactionId={}", transactionId);

            TransactionReceipt receipt = escrowContract.completeTransaction(BigInteger.valueOf(transactionId)).send();

            log.info("Transaction completed on blockchain. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to complete transaction on blockchain: transactionId={}, error={}", transactionId, e.getMessage(), e);
            throw new RuntimeException("Blockchain transaction completion failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 거래 환불 처리
     */
    public String refundTransactionOnBlockchain(Long transactionId) {
        try {
            String escrowContractAddress = blockchainService.getEscrowContractAddress();
            if (escrowContractAddress == null || escrowContractAddress.isEmpty()) {
                throw new RuntimeException("Escrow contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            EscrowContract escrowContract = EscrowContract.load(
                escrowContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Refunding transaction on blockchain: transactionId={}", transactionId);

            TransactionReceipt receipt = escrowContract.refundTransaction(BigInteger.valueOf(transactionId)).send();

            log.info("Transaction refunded on blockchain. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to refund transaction on blockchain: transactionId={}, error={}", transactionId, e.getMessage(), e);
            throw new RuntimeException("Blockchain transaction refund failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 아이템 정보 조회
     */
    public Tuple10<String, String, BigInteger, Boolean, String, BigInteger, BigInteger, BigInteger, String, String> getItemFromBlockchain(Long itemId) {
        try {
            String contractAddress = blockchainService.getItemInventoryContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                throw new RuntimeException("ItemInventory contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            ItemInventoryContract contract = ItemInventoryContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return contract.items(BigInteger.valueOf(itemId)).send();

        } catch (Exception e) {
            log.error("Failed to get item from blockchain: itemId={}, error={}", itemId, e.getMessage(), e);
            throw new RuntimeException("Blockchain item query failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 아이템 활성화/비활성화 상태 업데이트
     */
    public String updateItemAvailabilityOnBlockchain(Long itemId, Boolean available) {
        try {
            String contractAddress = blockchainService.getItemInventoryContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                throw new RuntimeException("ItemInventory contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            ItemInventoryContract contract = ItemInventoryContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Updating item availability on blockchain: itemId={}, available={}", itemId, available);

            // 스마트컨트랙트의 updateItem 함수 호출
            // 현재 구조상 이름, 설명, 가격, available 모두 업데이트해야 하므로
            // 먼저 기존 아이템 정보를 조회한 후 available만 변경하여 업데이트
            Tuple10<String, String, BigInteger, Boolean, String, BigInteger, BigInteger, BigInteger, String, String> itemData
                = contract.items(BigInteger.valueOf(itemId)).send();

            TransactionReceipt receipt = contract.updateItem(
                BigInteger.valueOf(itemId),
                itemData.component1(), // name
                itemData.component2(), // explanation
                itemData.component3(), // price
                available              // available (변경하고자 하는 값)
            ).send();

            log.info("Item availability updated on blockchain. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to update item availability on blockchain: itemId={}, error={}", itemId, e.getMessage(), e);
            throw new RuntimeException("Blockchain item availability update failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 에스크로 거래 정보 조회
     */
    public Tuple7<String, String, BigInteger, BigInteger, BigInteger, BigInteger, BigInteger> getEscrowTransactionFromBlockchain(Long transactionId) {
        try {
            String escrowContractAddress = blockchainService.getEscrowContractAddress();
            if (escrowContractAddress == null || escrowContractAddress.isEmpty()) {
                throw new RuntimeException("Escrow contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            EscrowContract escrowContract = EscrowContract.load(
                escrowContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return escrowContract.transactions(BigInteger.valueOf(transactionId)).send();

        } catch (Exception e) {
            log.error("Failed to get escrow transaction from blockchain: transactionId={}, error={}", transactionId, e.getMessage(), e);
            throw new RuntimeException("Blockchain escrow query failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 거래 상태 조회
     */
    public BigInteger getTransactionStatus(Long transactionId) {
        try {
            String escrowContractAddress = blockchainService.getEscrowContractAddress();
            if (escrowContractAddress == null || escrowContractAddress.isEmpty()) {
                throw new RuntimeException("Escrow contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            EscrowContract escrowContract = EscrowContract.load(
                escrowContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return escrowContract.getTransactionStatus(BigInteger.valueOf(transactionId)).send();

        } catch (Exception e) {
            log.error("Failed to get transaction status from blockchain: transactionId={}, error={}", transactionId, e.getMessage(), e);
            throw new RuntimeException("Blockchain transaction status query failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 토큰 전송 (Admin이 대신 실행)
     */
    public String transferTokenOnBlockchain(String fromAddress, String toAddress, BigInteger amount) {
        try {
            String tokenContractAddress = blockchainService.getTokenContractAddress();
            if (tokenContractAddress == null || tokenContractAddress.isEmpty()) {
                throw new RuntimeException("Token contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            TokenContract tokenContract = TokenContract.load(
                tokenContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Transferring tokens: from={}, to={}, amount={}", fromAddress, toAddress, amount);

            // Admin이 대신 transferFrom을 실행 (사전에 approve가 되어있어야 함)
            TransactionReceipt receipt = tokenContract.transferFrom(fromAddress, toAddress, amount).send();

            log.info("Token transfer completed. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to transfer tokens: from={}, to={}, amount={}, error={}", fromAddress, toAddress, amount, e.getMessage(), e);
            throw new RuntimeException("Blockchain token transfer failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 토큰 발행 (Admin만 가능)
     */
    public String mintTokenOnBlockchain(String toAddress, BigInteger amount) {
        try {
            String tokenContractAddress = blockchainService.getTokenContractAddress();
            if (tokenContractAddress == null || tokenContractAddress.isEmpty()) {
                throw new RuntimeException("Token contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            TokenContract tokenContract = TokenContract.load(
                tokenContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            log.info("Minting tokens: to={}, amount={}", toAddress, amount);

            TransactionReceipt receipt = tokenContract.mint(toAddress, amount).send();

            log.info("Token minting completed. Transaction hash: {}", receipt.getTransactionHash());
            return receipt.getTransactionHash();

        } catch (Exception e) {
            log.error("Failed to mint tokens: to={}, amount={}, error={}", toAddress, amount, e.getMessage(), e);
            throw new RuntimeException("Blockchain token minting failed: " + e.getMessage(), e);
        }
    }

    /**
     * 블록체인에서 토큰 잔액 조회
     */
    public BigInteger getTokenBalanceFromBlockchain(String address) {
        try {
            String tokenContractAddress = blockchainService.getTokenContractAddress();
            if (tokenContractAddress == null || tokenContractAddress.isEmpty()) {
                throw new RuntimeException("Token contract address not configured");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            TokenContract tokenContract = TokenContract.load(
                tokenContractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return tokenContract.balanceOf(address).send();

        } catch (Exception e) {
            log.error("Failed to get token balance from blockchain: address={}, error={}", address, e.getMessage(), e);
            throw new RuntimeException("Blockchain token balance query failed: " + e.getMessage(), e);
        }
    }

    /**
     * 컨트랙트 연결 상태 확인
     */
    public boolean isContractConfigured() {
        String tokenAddress = blockchainService.getTokenContractAddress();
        String itemInventoryAddress = blockchainService.getItemInventoryContractAddress();
        String escrowAddress = blockchainService.getEscrowContractAddress();
        return tokenAddress != null && !tokenAddress.isEmpty()
            && itemInventoryAddress != null && !itemInventoryAddress.isEmpty()
            && escrowAddress != null && !escrowAddress.isEmpty()
            && blockchainService.isConnected();
    }
}