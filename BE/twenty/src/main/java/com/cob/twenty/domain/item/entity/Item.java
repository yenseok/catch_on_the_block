package com.cob.twenty.domain.item.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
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


  @CreatedDate
  @Column(name = "registered_at", nullable = false, updatable = false)
  private LocalDateTime registeredAt;

  @LastModifiedDate
  @Column(name = "updated_at")
  private LocalDateTime updatedAt;

  @Column(name = "sales_count", nullable = false)
  @Builder.Default
  private Long salesCount = 0L;

  @Column(name = "model_file_url", length = 500, nullable = false)
  private String modelFileUrl;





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

}
