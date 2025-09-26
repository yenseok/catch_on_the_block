package com.cob.twenty.domain.user.entity;

import io.micrometer.core.annotation.Counted;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigInteger;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "username", unique = true, nullable = false, length = 50)
    private String username;

    @Column(name = "email", unique = true, nullable = false, length = 100)
    private String email;

    @Column(name = "password", nullable = false, length = 255)
    private String password;

    @Column(name = "wallet_address", unique = true, length = 42)
    private String walletAddress;

    @Column(name = "private_key_encrypted", length = 200)
    private String privateKeyEncrypted;

    @Column(name = "token_balance", precision = 65, scale = 0)
    @Builder.Default
    private BigInteger tokenBalance = BigInteger.ZERO;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public void updateTokenBalance(BigInteger newBalance){
      this.tokenBalance = newBalance;
      this.updatedAt = LocalDateTime.now();
    }

    public boolean hasSufficientBalance(BigInteger requiredAmount){
      return this.tokenBalance.compareTo(requiredAmount) >= 0;
    }

}
