package com.cob.twenty.domain.market.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.bouncycastle.crypto.prng.ThreadedSeedGenerator;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigInteger;
import java.time.LocalDateTime;

@Entity
@Table(name = "items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class Item {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "blockchain_item_id", unique = true, nullable = false)
  private Long blockchainItemId;

  @Column(name = "name", nullable = false, length = 100)
  private String name;

  @Column(name = "explanation", columnDefinition = "TEXT")
  private String explanation;

  @Column(name = "price", precision = 65, scale = 0, nullable = false)
  private BigInteger price;

  @Column(name = "available", nullable = false)
  @Builder.Default
  private Boolean available = true;

  @Column(name = "seller_id", nullable = false)
  private Long sellerId;

  @Column(name = "seller_address", nullable = false, length = 42)
  private String sellerAddress;

  @CreatedDate
  @Column(name = "registered_at", nullable = false, updatable = false)
  private LocalDateTime registeredAt;

  @LastModifiedDate
  @Column(name = "updated_at")
  private LocalDateTime updatedAt;

  @Column(name = "sales_count", nullable = false)
  @Builder.Default
  private Long salesCount = 0L;

  @Column(name = "model_file_url", length = 500)
  private String modelFileUrl;

  @Column(name = "glb_file_hash", length = 200)
  private String glbFileHash;

  @Column(name = "image_url", length = 500)
  private String imageUrl;

  @Column(name = "model_file_format", length = 10)
  @Builder.Default
  private String modelFileFormat = "GLB";

  @Column(name = "model_file_size")
  private Integer modelFileSize;

  @Column(name = "blockchain_tx_hash", length = 66)
  private String blockchainTxHash;

  public void incrementSalesCount() {
    this.salesCount++;
    this.updatedAt = LocalDateTime.now();
  }

  public void updateAvailability(boolean available){
    this.available = available;
    this.updatedAt = LocalDateTime.now();
  }

  public boolean isOwnedBy(Long userId){
    return this.sellerId.equals(userId);
  }

  public boolean isOwnedBy(String walletAddress){
    return this.sellerAddress.equals(walletAddress);
  }
}
