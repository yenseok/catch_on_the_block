package com.cob.twenty.domain.blockchain.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.blockchain.service.BlockchainService;
import com.cob.twenty.domain.blockchain.service.EscrowService;
import com.cob.twenty.domain.blockchain.service.WalletService;
import com.cob.twenty.domain.blockchain.service.ContractService;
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
    private final EscrowService escrowService;
    private final WalletService walletService;
    private final ContractService contractService;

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
     * 에스크로 시스템 상태 확인
     */
    @GetMapping("/escrow/status")
    public ApiResponse<String> getEscrowStatus() {
        String status = escrowService.getEscrowStatus();
        return ApiResponse.success("Escrow system status retrieved successfully", status);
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
     * 구매 거래 승인 (관리자 기능)
     */
    @PostMapping("/escrow/approve/{purchaseId}")
    public ApiResponse<String> approvePurchase(@PathVariable Long purchaseId) {
        try {
            escrowService.completePurchaseTransaction(purchaseId);
            return ApiResponse.success("Purchase approved successfully",
                "Purchase " + purchaseId + " has been completed");
        } catch (Exception e) {
            log.error("Failed to approve purchase {}: {}", purchaseId, e.getMessage());
            return ApiResponse.error("Failed to approve purchase: " + e.getMessage());
        }
    }

    /**
     * 구매 거래 환불 (관리자 기능)
     */
    @PostMapping("/escrow/refund/{purchaseId}")
    public ApiResponse<String> refundPurchase(
            @PathVariable Long purchaseId,
            @RequestParam(defaultValue = "Admin refund") String reason) {
        try {
            escrowService.refundPurchaseTransaction(purchaseId, reason);
            return ApiResponse.success("Purchase refunded successfully",
                "Purchase " + purchaseId + " has been refunded. Reason: " + reason);
        } catch (Exception e) {
            log.error("Failed to refund purchase {}: {}", purchaseId, e.getMessage());
            return ApiResponse.error("Failed to refund purchase: " + e.getMessage());
        }
    }

    /**
     * 블록체인에서 아이템 정보 조회
     */
    @GetMapping("/item/{itemId}")
    public ApiResponse<String> getItemFromBlockchain(@PathVariable Long itemId) {
        try {
            var itemData = contractService.getItemFromBlockchain(itemId);
            String result = String.format(
                "Item %d from blockchain:\n" +
                "Name: %s\n" +
                "Explanation: %s\n" +
                "Price: %s CTB\n" +
                "Available: %s\n" +
                "Seller: %s\n" +
                "Registered At: %s\n" +
                "Updated At: %s\n" +
                "Sales Count: %s\n" +
                "GLB File Hash: %s\n" +
                "Image URL: %s",
                itemId,
                itemData.component1(),
                itemData.component2(),
                itemData.component3(),
                itemData.component4(),
                itemData.component5(),
                itemData.component6(),
                itemData.component7(),
                itemData.component8(),
                itemData.component9(),
                itemData.component10()
            );
            return ApiResponse.success("Item data retrieved from blockchain", result);
        } catch (Exception e) {
            log.error("Failed to get item {} from blockchain: {}", itemId, e.getMessage());
            return ApiResponse.error("Failed to get item from blockchain: " + e.getMessage());
        }
    }
}