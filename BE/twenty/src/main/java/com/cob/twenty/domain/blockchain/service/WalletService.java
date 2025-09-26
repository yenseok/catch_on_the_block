package com.cob.twenty.domain.blockchain.service;

import com.cob.twenty.domain.user.entity.User;
import com.cob.twenty.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigInteger;

@Service
@RequiredArgsConstructor
@Slf4j
public class WalletService {

    private final UserRepository userRepository;
    private final BlockchainService blockchainService;

    /**
     * 사용자의 CTB 토큰 잔액 조회 (DB 기준)
     */
    public BigInteger getUserTokenBalance(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));
        return user.getTokenBalance();
    }

    /**
     * Admin이 사용자에게 CTB 토큰 지급 (DB 업데이트)
     */
    @Transactional
    public void mintTokensToUser(Long userId, BigInteger amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));

        BigInteger newBalance = user.getTokenBalance().add(amount);
        user.updateTokenBalance(newBalance);
        userRepository.save(user);

        log.info("Minted {} CTB tokens to user {}, new balance: {}", amount, userId, newBalance);
    }

    /**
     * 사용자 잔액 차감 (구매 시 사용)
     */
    @Transactional
    public boolean deductUserBalance(Long userId, BigInteger amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));

        if (!user.hasSufficientBalance(amount)) {
            log.warn("Insufficient balance for user {}: required={}, current={}",
                    userId, amount, user.getTokenBalance());
            return false;
        }

        BigInteger newBalance = user.getTokenBalance().subtract(amount);
        user.updateTokenBalance(newBalance);
        userRepository.save(user);

        log.info("Deducted {} CTB tokens from user {}, new balance: {}", amount, userId, newBalance);
        return true;
    }

    /**
     * 사용자 잔액 환불 (거래 취소 시 사용)
     */
    @Transactional
    public void refundUserBalance(Long userId, BigInteger amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found: " + userId));

        BigInteger newBalance = user.getTokenBalance().add(amount);
        user.updateTokenBalance(newBalance);
        userRepository.save(user);

        log.info("Refunded {} CTB tokens to user {}, new balance: {}", amount, userId, newBalance);
    }

    /**
     * 판매자에게 수익 지급 (에스크로 완료 시 사용)
     */
    @Transactional
    public void payoutToSeller(Long sellerId, BigInteger amount) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new RuntimeException("Seller not found: " + sellerId));

        BigInteger newBalance = seller.getTokenBalance().add(amount);
        seller.updateTokenBalance(newBalance);
        userRepository.save(seller);

        log.info("Paid {} CTB tokens to seller {}, new balance: {}", amount, sellerId, newBalance);
    }

    /**
     * Admin의 실제 ETH 잔액 조회
     */
    public BigInteger getAdminEthBalance() {
        String adminAddress = blockchainService.getAdminAddress();
        return blockchainService.getEthBalance(adminAddress);
    }

    /**
     * 전체 시스템의 CTB 토큰 발행량 조회 (모든 사용자 잔액 합계)
     */
    public BigInteger getTotalIssuedTokens() {
        return userRepository.findAll().stream()
                .map(User::getTokenBalance)
                .reduce(BigInteger.ZERO, BigInteger::add);
    }

    /**
     * 지갑 시스템 상태 조회
     */
    public String getWalletSystemStatus() {
        StringBuilder status = new StringBuilder();
        status.append("=== Wallet System Status ===\n");
        status.append("Admin ETH Balance: ").append(getAdminEthBalance()).append(" wei\n");
        status.append("Total Issued CTB Tokens: ").append(getTotalIssuedTokens()).append(" CTB\n");
        status.append("Total Users: ").append(userRepository.count()).append("\n");
        return status.toString();
    }
}