package com.cob.twenty.domain.purchase.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.math.BigInteger;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchases")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class Purchase {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;


  @Column(name = "item_id", nullable = false)
  private Long itemId;

  @Column(name = "buyer_id", nullable = false)
  private Long buyerId;

  @Column(name = "buyer_address", nullable = false, length = 42)
  private String buyerAddress;

  @Column(name = "seller_id", nullable = false)
  private Long sellerId;


  @Column(name = "price", precision = 65, scale = 0, nullable = false)
  private BigInteger price;

  @Enumerated(EnumType.STRING)
  @Column(name = "state", nullable = false)
  @Builder.Default
  private PurchaseState status = PurchaseState.PURCHASED;


  @CreatedDate
  @Column(name = "created_at", nullable = false, updatable = false)
  private LocalDateTime createdAt;

  @LastModifiedDate
  @Column(name = "updated_at")
  private LocalDateTime updatedAt;

  @Column(name = "completed_at")
  private LocalDateTime completedAt;

  public void updateStatus(PurchaseState newStatus) {
    this.status = newStatus;
    this.updatedAt = LocalDateTime.now();

    if (newStatus == PurchaseState.COMPLETED) {
      this.completedAt = LocalDateTime.now();
    }
  }


  public boolean isCompleted() {
    return this.status == PurchaseState.COMPLETED;
  }

  public boolean isCancelled(){
    return this.status == PurchaseState.CANCELLED;
  }


}
