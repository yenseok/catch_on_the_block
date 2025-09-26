package com.cob.twenty.domain.blockchain.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.methods.response.EthGetBalance;
import org.web3j.protocol.core.DefaultBlockParameterName;

import java.math.BigInteger;

@Service
@RequiredArgsConstructor
@Slf4j
public class BlockchainService {

    private final Web3j web3j;

    @Value("${blockchain.admin.private-key}")
    private String adminPrivateKey;

    @Value("${blockchain.admin.address}")
    private String adminAddress;

    @Value("${blockchain.contracts.token:}")
    private String tokenContractAddress;

    @Value("${blockchain.contracts.item-inventory:}")
    private String itemInventoryContractAddress;

    @Value("${blockchain.contracts.escrow:}")
    private String escrowContractAddress;

    /**
     * 지갑 주소의 ETH 잔액 조회
     */
    public BigInteger getEthBalance(String walletAddress) {
        try {
            EthGetBalance ethGetBalance = web3j.ethGetBalance(walletAddress, DefaultBlockParameterName.LATEST).send();
            return ethGetBalance.getBalance();
        } catch (Exception e) {
            log.error("Failed to get ETH balance for address: {}", walletAddress, e);
            return BigInteger.ZERO;
        }
    }

    /**
     * Admin 지갑 크리덴셜 조회
     */
    public Credentials getAdminCredentials() {
        return Credentials.create(adminPrivateKey);
    }

    /**
     * Admin 지갑 주소 조회
     */
    public String getAdminAddress() {
        return adminAddress;
    }

    /**
     * 토큰 컨트랙트 주소 조회
     */
    public String getTokenContractAddress() {
        return tokenContractAddress;
    }

    /**
     * ItemInventory 컨트랙트 주소 조회
     */
    public String getItemInventoryContractAddress() {
        return itemInventoryContractAddress;
    }

    /**
     * Escrow 컨트랙트 주소 조회
     */
    public String getEscrowContractAddress() {
        return escrowContractAddress;
    }

    /**
     * Ganache 네트워크 연결 상태 확인
     */
    public boolean isConnected() {
        try {
            return !web3j.web3ClientVersion().send().hasError();
        } catch (Exception e) {
            log.error("Failed to check Web3 connection", e);
            return false;
        }
    }

    /**
     * 네트워크 ID 확인
     */
    public String getNetworkId() {
        try {
            return web3j.netVersion().send().getNetVersion();
        } catch (Exception e) {
            log.error("Failed to get network ID", e);
            return "unknown";
        }
    }

    /**
     * 블록체인 연결 상태 및 설정 정보 조회
     */
    public String getBlockchainStatus() {
        StringBuilder status = new StringBuilder();
        status.append("Connected: ").append(isConnected()).append("\n");
        status.append("Network ID: ").append(getNetworkId()).append("\n");
        status.append("Admin Address: ").append(adminAddress).append("\n");
        status.append("Token Contract: ").append(tokenContractAddress.isEmpty() ? "Not Set" : tokenContractAddress).append("\n");
        status.append("ItemInventory Contract: ").append(itemInventoryContractAddress.isEmpty() ? "Not Set" : itemInventoryContractAddress).append("\n");
        status.append("Escrow Contract: ").append(escrowContractAddress.isEmpty() ? "Not Set" : escrowContractAddress);
        return status.toString();
    }
}