package com.cob.twenty.domain.blockchain.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.blockchain.service.BlockchainService;
import com.cob.twenty.domain.blockchain.service.WalletService;
import com.cob.twenty.domain.blockchain.service.PurchaseRecordService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.math.BigInteger;

@RestController
@RequestMapping("/api/blockchain")
@RequiredArgsConstructor
@Slf4j
public class BlockchainController {

    private final BlockchainService blockchainService;
    private final WalletService walletService;
    private final PurchaseRecordService purchaseRecordService;

    /**
     * 블록체인 연결 상태 확인
     */
    @GetMapping("/status")
    public ApiResponse<String> getBlockchainStatus() {
        String status = blockchainService.getBlockchainStatus();
        return ApiResponse.success("Blockchain status retrieved successfully", status);
    }

    /**
     * 지갑 시스템 상태 확인
     */
    @GetMapping("/wallet/status")
    public ApiResponse<String> getWalletStatus() {
        String status = walletService.getWalletSystemStatus();
        return ApiResponse.success("Wallet system status retrieved successfully", status);
    }

    /**
     * 구매 기록 시스템 상태 확인
     */
    @GetMapping("/purchase-record/status")
    public ApiResponse<String> getPurchaseRecordStatus() {
        try {
            BigInteger totalPurchases = purchaseRecordService.getTotalPurchases();
            String status = "Total purchases recorded on blockchain: " + totalPurchases;
            return ApiResponse.success("Purchase record system status retrieved successfully", status);
        } catch (Exception e) {
            log.error("Failed to get purchase record status: {}", e.getMessage());
            return ApiResponse.error("Failed to get purchase record status: " + e.getMessage());
        }
    }

    /**
     * 사용자에게 CTB 토큰 지급 (관리자 기능)
     */
    @PostMapping("/wallet/mint/{userId}")
    public ApiResponse<String> mintTokensToUser(
            @PathVariable Long userId,
            @RequestParam BigInteger amount) {
        try {
            walletService.mintTokensToUser(userId, amount);
            return ApiResponse.success("Tokens minted successfully",
                "Minted " + amount + " CTB tokens to user " + userId);
        } catch (Exception e) {
            log.error("Failed to mint tokens to user {}: {}", userId, e.getMessage());
            return ApiResponse.error("Failed to mint tokens: " + e.getMessage());
        }
    }

    /**
     * 사용자 토큰 잔액 조회
     */
    @GetMapping("/wallet/balance/{userId}")
    public ApiResponse<BigInteger> getUserBalance(@PathVariable Long userId) {
        try {
            BigInteger balance = walletService.getUserTokenBalance(userId);
            return ApiResponse.success("User balance retrieved successfully", balance);
        } catch (Exception e) {
            log.error("Failed to get user balance for {}: {}", userId, e.getMessage());
            return ApiResponse.error("Failed to get balance: " + e.getMessage());
        }
    }

    /**
     * 블록체인에서 구매 기록 조회
     */
    @GetMapping("/purchase-record/{purchaseId}")
    public ApiResponse<String> getPurchaseRecord(@PathVariable Long purchaseId) {
        try {
            var purchaseRecord = purchaseRecordService.getPurchaseFromBlockchain(purchaseId);
            if (purchaseRecord == null) {
                return ApiResponse.error("Purchase record not found on blockchain");
            }

            String result = String.format(
                "Purchase %d from blockchain:\n" +
                "Item ID: %d\n" +
                "Buyer ID: %d\n" +
                "Seller ID: %d\n" +
                "Price: %s CTB\n" +
                "Item Name: %s\n" +
                "Timestamp: %s",
                purchaseRecord.purchaseId,
                purchaseRecord.itemId,
                purchaseRecord.buyerId,
                purchaseRecord.sellerId,
                purchaseRecord.price,
                purchaseRecord.itemName,
                purchaseRecord.timestamp
            );
            return ApiResponse.success("Purchase record retrieved from blockchain", result);
        } catch (Exception e) {
            log.error("Failed to get purchase record {} from blockchain: {}", purchaseId, e.getMessage());
            return ApiResponse.error("Failed to get purchase record from blockchain: " + e.getMessage());
        }
    }

    /**
     * 사용자의 구매 내역 조회
     */
    @GetMapping("/purchase-record/user/{userId}")
    public ApiResponse<String> getUserPurchaseRecords(@PathVariable Long userId) {
        try {
            var purchaseIds = purchaseRecordService.getUserPurchases(userId);
            String result = "User " + userId + " purchase records: " + purchaseIds.toString();
            return ApiResponse.success("User purchase records retrieved from blockchain", result);
        } catch (Exception e) {
            log.error("Failed to get user purchase records for {}: {}", userId, e.getMessage());
            return ApiResponse.error("Failed to get user purchase records: " + e.getMessage());
        }
    }

}