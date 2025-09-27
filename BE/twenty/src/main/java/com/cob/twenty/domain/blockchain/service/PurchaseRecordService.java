package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.blockchain.contract.PurchaseRecordContract;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.gas.DefaultGasProvider;
import org.web3j.tuples.generated.Tuple9;

import java.math.BigInteger;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseRecordService {

    private final Web3j web3j;
    private final BlockchainService blockchainService;

    /**
     * 구매 기록을 블록체인에 저장하고 purchaseId 반환
     * @param itemId 아이템 ID
     * @param buyerId 구매자 ID
     * @param sellerId 판매자 ID
     * @param price 구매 가격
     * @param itemName 아이템 이름
     * @return 블록체인에서 생성된 purchaseId
     */
    public Long recordPurchaseAndGetId(Long itemId, Long buyerId, Long sellerId,
                                      BigInteger price, String itemName) {
        try {
            String contractAddress = blockchainService.getPurchaseRecordContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                log.error("PurchaseRecord contract address not set");
                throw new RuntimeException("블록체인 설정이 올바르지 않습니다");
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            PurchaseRecordContract contract = PurchaseRecordContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            // 다음 purchaseId는 현재 totalPurchases + 1
            BigInteger nextPurchaseId = contract.totalPurchases().send().add(BigInteger.ONE);

            TransactionReceipt receipt = contract.recordPurchase(
                nextPurchaseId,
                BigInteger.valueOf(itemId),
                BigInteger.valueOf(buyerId),
                BigInteger.valueOf(sellerId),
                price,
                itemName
            ).send();

            log.info("Purchase recorded on blockchain: purchaseId={}, txHash={}",
                    nextPurchaseId, receipt.getTransactionHash());

            return nextPurchaseId.longValue();

        } catch (Exception e) {
            log.error("Failed to record purchase on blockchain", e);
            throw new RuntimeException("블록체인 구매 기록 실패", e);
        }
    }

    /**
     * 구매 기록을 블록체인에 저장 (기존 메서드 - 호환성 유지)
     * @param purchaseId DB의 purchase ID
     * @param itemId 아이템 ID
     * @param buyerId 구매자 ID
     * @param sellerId 판매자 ID
     * @param price 구매 가격
     * @param itemName 아이템 이름
     */
    public void recordPurchase(Long purchaseId, Long itemId, Long buyerId, Long sellerId,
                              BigInteger price, String itemName) {
        try {
            String contractAddress = blockchainService.getPurchaseRecordContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                log.error("PurchaseRecord contract address not set");
                return;
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            PurchaseRecordContract contract = PurchaseRecordContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            TransactionReceipt receipt = contract.recordPurchase(
                BigInteger.valueOf(purchaseId),
                BigInteger.valueOf(itemId),
                BigInteger.valueOf(buyerId),
                BigInteger.valueOf(sellerId),
                price,
                itemName
            ).send();

            log.info("Purchase recorded on blockchain: purchaseId={}, txHash={}",
                    purchaseId, receipt.getTransactionHash());

        } catch (Exception e) {
            log.error("Failed to record purchase on blockchain: purchaseId={}", purchaseId, e);
            // 블록체인 기록 실패해도 DB 트랜잭션은 계속 진행
        }
    }

    /**
     * 블록체인에서 구매 기록 조회
     * @param purchaseId 구매 ID
     */
    public PurchaseRecord getPurchaseFromBlockchain(Long purchaseId) {
        try {
            String contractAddress = blockchainService.getPurchaseRecordContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                log.error("PurchaseRecord contract address not set");
                return null;
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            PurchaseRecordContract contract = PurchaseRecordContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            Tuple9<BigInteger, BigInteger, String, String, BigInteger, BigInteger, BigInteger, BigInteger, String>
                result = contract.getPurchase(BigInteger.valueOf(purchaseId)).send();

            return new PurchaseRecord(
                result.component1().longValue(),  // purchaseId
                result.component2().longValue(),  // itemId
                result.component5().longValue(),  // buyerId
                result.component6().longValue(),  // sellerId
                result.component7(),              // price
                result.component9(),              // itemName
                result.component8()               // timestamp
            );

        } catch (Exception e) {
            log.error("Failed to get purchase from blockchain: purchaseId={}", purchaseId, e);
            return null;
        }
    }

    /**
     * 사용자의 구매 내역 조회
     * @param buyerId 구매자 ID
     */
    public List<BigInteger> getUserPurchases(Long buyerId) {
        try {
            String contractAddress = blockchainService.getPurchaseRecordContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                log.error("PurchaseRecord contract address not set");
                return List.of();
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            PurchaseRecordContract contract = PurchaseRecordContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return contract.getUserPurchases(BigInteger.valueOf(buyerId)).send();

        } catch (Exception e) {
            log.error("Failed to get user purchases from blockchain: buyerId={}", buyerId, e);
            return List.of();
        }
    }

    /**
     * 총 구매 건수 조회
     */
    public BigInteger getTotalPurchases() {
        try {
            String contractAddress = blockchainService.getPurchaseRecordContractAddress();
            if (contractAddress == null || contractAddress.isEmpty()) {
                log.error("PurchaseRecord contract address not set");
                return BigInteger.ZERO;
            }

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            PurchaseRecordContract contract = PurchaseRecordContract.load(
                contractAddress, web3j, adminCredentials, new DefaultGasProvider()
            );

            return contract.totalPurchases().send();

        } catch (Exception e) {
            log.error("Failed to get total purchases from blockchain", e);
            return BigInteger.ZERO;
        }
    }

    /**
     * 구매 기록 데이터 클래스
     */
    public static class PurchaseRecord {
        public final Long purchaseId;
        public final Long itemId;
        public final Long buyerId;
        public final Long sellerId;
        public final BigInteger price;
        public final String itemName;
        public final BigInteger timestamp;

        public PurchaseRecord(Long purchaseId, Long itemId, Long buyerId, Long sellerId,
                             BigInteger price, String itemName, BigInteger timestamp) {
            this.purchaseId = purchaseId;
            this.itemId = itemId;
            this.buyerId = buyerId;
            this.sellerId = sellerId;
            this.price = price;
            this.itemName = itemName;
            this.timestamp = timestamp;
        }
    }
}