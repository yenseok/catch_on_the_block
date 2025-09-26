package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.purchase.entity.Purchase;
import com.cob.twenty.domain.purchase.repository.PurchaseRepository;
import com.cob.twenty.domain.item.entity.Item;
import com.cob.twenty.domain.item.repository.ItemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;

import java.math.BigInteger;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class EscrowService {

    private final Web3j web3j;
    private final BlockchainService blockchainService;
    private final WalletService walletService;
    private final PurchaseRepository purchaseRepository;
    private final ItemRepository itemRepository;
    private final ContractService contractService;

    @Value("${blockchain.auto-approve.enabled:false}")
    private boolean autoApproveEnabled;

    @Value("${blockchain.auto-approve.threshold:0}")
    private long autoApproveThreshold;

    /**
     * 구매 요청 처리 (에스크로 시작)
     * 1. DB에서 구매자 잔액 확인 및 차감
     * 2. Purchase 엔티티 생성
     * 3. 필요시 실제 블록체인 거래 생성
     */
    @Transactional
    public Long createPurchaseTransaction(Long itemId, Long buyerId) {
        // 아이템 정보 조회
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new RuntimeException("Item not found: " + itemId));

        if (!item.getAvailable()) {
            throw new RuntimeException("Item is not available for purchase");
        }

        if (item.getSellerId().equals(buyerId)) {
            throw new RuntimeException("Cannot purchase your own item");
        }

        // 구매자 잔액 확인 및 차감
        if (!walletService.deductUserBalance(buyerId, item.getPrice())) {
            throw new RuntimeException("Insufficient balance for purchase");
        }

        // Purchase 엔티티 생성
        Purchase purchase = Purchase.builder()
                .itemId(itemId)
                .buyerId(buyerId)
                .sellerId(item.getSellerId())
                .price(item.getPrice())
                .build();

        purchase = purchaseRepository.save(purchase);

        // 아이템 상태는 변경하지 않음 (무제한 판매)
        // 판매자가 직접 비활성화할 수 있음

        log.info("Purchase transaction created: purchaseId={}, itemId={}, buyerId={}, sellerId={}, price={}",
                purchase.getId(), itemId, buyerId, item.getSellerId(), item.getPrice());

        // 블록체인 에스크로 거래 생성 시도
        String blockchainTxHash = null;
        if (contractService.isContractConfigured()) {
            try {
                log.info("Creating blockchain escrow transaction: purchaseId={}, itemId={}", purchase.getId(), itemId);
                blockchainTxHash = contractService.purchaseItemOnBlockchain(itemId, "buyer_address_placeholder");
                log.info("Blockchain escrow transaction created: purchaseId={}, txHash={}", purchase.getId(), blockchainTxHash);
            } catch (Exception e) {
                log.error("Failed to create blockchain escrow, continuing with DB only: {}", e.getMessage());
                // 블록체인 실패해도 DB 거래는 유지
            }
        }

        // 자동 승인 체크
        if (shouldAutoApprove(item.getPrice())) {
            log.info("Auto-approving purchase due to low amount: purchaseId={}, price={}", purchase.getId(), item.getPrice());
            completePurchaseTransaction(purchase.getId());
        }

        return purchase.getId();
    }

    /**
     * 거래 승인 및 완료 처리
     * 1. 판매자에게 수익 지급
     * 2. Purchase 완료 처리
     * 3. 필요시 실제 블록체인 거래 완료
     */
    @Transactional
    public void completePurchaseTransaction(Long purchaseId) {
        Purchase purchase = purchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new RuntimeException("Purchase not found: " + purchaseId));

        if (purchase.getCompletedAt() != null) {
            throw new RuntimeException("Purchase already completed");
        }

        // 1. 블록체인에서 거래 완료 처리 시도
        String blockchainTxHash = null;
        if (contractService.isContractConfigured()) {
            try {
                log.info("Completing transaction on blockchain: purchaseId={}", purchaseId);
                blockchainTxHash = contractService.completeTransactionOnBlockchain(purchaseId);
                log.info("Transaction completed on blockchain: purchaseId={}, txHash={}", purchaseId, blockchainTxHash);
            } catch (Exception e) {
                log.error("Failed to complete transaction on blockchain: {}", e.getMessage());
                // 블록체인 실패해도 DB는 완료 처리
            }
        }

        // 2. 판매자에게 수익 지급
        walletService.payoutToSeller(purchase.getSellerId(), purchase.getPrice());

        // 3. Purchase 완료 처리
        purchase = Purchase.builder()
                .id(purchase.getId())
                .itemId(purchase.getItemId())
                .buyerId(purchase.getBuyerId())
                .sellerId(purchase.getSellerId())
                .price(purchase.getPrice())
                .createdAt(purchase.getCreatedAt())
                .updatedAt(LocalDateTime.now())
                .completedAt(LocalDateTime.now())
                .build();

        purchaseRepository.save(purchase);

        // 아이템 판매 횟수 증가
        Item item = itemRepository.findById(purchase.getItemId()).orElse(null);
        if (item != null) {
            item.incrementSalesCount();
            itemRepository.save(item);
        }

        log.info("Purchase transaction completed: purchaseId={}, sellerId={}, amount={}",
                purchaseId, purchase.getSellerId(), purchase.getPrice());
    }

    /**
     * 거래 취소 및 환불 처리
     * 1. 구매자에게 환불
     * 2. 아이템을 다시 판매 가능 상태로 변경
     * 3. Purchase 취소 처리
     */
    @Transactional
    public void refundPurchaseTransaction(Long purchaseId, String reason) {
        Purchase purchase = purchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new RuntimeException("Purchase not found: " + purchaseId));

        if (purchase.getCompletedAt() != null) {
            throw new RuntimeException("Cannot refund completed purchase");
        }

        // 1. 블록체인에서 거래 환불 처리 시도
        String blockchainTxHash = null;
        if (contractService.isContractConfigured()) {
            try {
                log.info("Refunding transaction on blockchain: purchaseId={}", purchaseId);
                blockchainTxHash = contractService.refundTransactionOnBlockchain(purchaseId);
                log.info("Transaction refunded on blockchain: purchaseId={}, txHash={}", purchaseId, blockchainTxHash);
            } catch (Exception e) {
                log.error("Failed to refund transaction on blockchain: {}", e.getMessage());
                // 블록체인 실패해도 DB는 환불 처리
            }
        }

        // 2. 구매자에게 환불
        walletService.refundUserBalance(purchase.getBuyerId(), purchase.getPrice());

        // 3. 아이템 상태는 변경하지 않음 (이미 무제한 판매 상태)

        // Purchase는 그대로 두되, 환불 처리 마킹 (별도 필드가 있다면)
        // 현재 스키마에는 별도 상태 필드가 없으므로 로그만 남김

        log.info("Purchase transaction refunded: purchaseId={}, buyerId={}, amount={}, reason={}",
                purchaseId, purchase.getBuyerId(), purchase.getPrice(), reason);
    }

    /**
     * 실제 블록체인 거래 생성 (필요시 사용)
     * Admin이 ItemInventory 컨트랙트의 purchaseItem 함수 호출
     */
    public String createBlockchainTransaction(Long itemId, String buyerAddress, BigInteger price) {
        try {
            // 실제 구현 시에는 컨트랙트 ABI를 생성하고 호출
            // 현재는 로그만 남김
            log.info("Creating blockchain transaction: itemId={}, buyer={}, price={}", itemId, buyerAddress, price);

            Credentials adminCredentials = blockchainService.getAdminCredentials();
            String contractAddress = blockchainService.getItemInventoryContractAddress();

            // TODO: 실제 컨트랙트 호출 구현
            // ItemInventory contract = ItemInventory.load(contractAddress, web3j, adminCredentials, gasProvider);
            // TransactionReceipt receipt = contract.purchaseItem(BigInteger.valueOf(itemId)).send();
            // return receipt.getTransactionHash();

            return "mock_transaction_hash_" + System.currentTimeMillis();
        } catch (Exception e) {
            log.error("Failed to create blockchain transaction", e);
            throw new RuntimeException("Blockchain transaction failed", e);
        }
    }

    /**
     * 에스크로 시스템 상태 조회
     */
    public String getEscrowStatus() {
        long pendingCount = purchaseRepository.countByCompletedAtIsNull();
        long completedCount = purchaseRepository.countByCompletedAtIsNotNull();

        StringBuilder status = new StringBuilder();
        status.append("=== Escrow System Status ===\n");
        status.append("Pending Transactions: ").append(pendingCount).append("\n");
        status.append("Completed Transactions: ").append(completedCount).append("\n");
        status.append("Blockchain Connected: ").append(blockchainService.isConnected()).append("\n");
        return status.toString();
    }

    /**
     * 자동 승인 여부 판단
     * @param price 아이템 가격
     * @return 자동 승인 여부
     */
    private boolean shouldAutoApprove(BigInteger price) {
        if (!autoApproveEnabled) {
            return false;
        }

        BigInteger threshold = BigInteger.valueOf(autoApproveThreshold);
        boolean shouldApprove = price.compareTo(threshold) <= 0;

        log.debug("Auto-approve check: price={}, threshold={}, enabled={}, result={}",
                price, threshold, autoApproveEnabled, shouldApprove);

        return shouldApprove;
    }
}