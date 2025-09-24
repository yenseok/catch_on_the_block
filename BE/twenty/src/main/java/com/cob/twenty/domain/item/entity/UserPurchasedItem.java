package com.cob.twenty.domain.item.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "user_purchased_items")
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserPurchasedItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "user_id", nullable = false)
  private Long userId;

  @Column(name = "item_id", nullable = false)
  private Long itemId;

  @Column(name = "purchase_id", nullable = false)
  private Long purchaseId;

  @Column(name = "purchased_at", nullable = false)
  private LocalDateTime purchasedAt;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "item_id", insertable = false, updatable = false)
  private Item item;
}
