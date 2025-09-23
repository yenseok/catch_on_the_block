package com.cob.twenty.domain.market.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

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

  @Column(name = "explanation")
  private String explanation;

  @Column(name = "available", nullable = false)
  @Builder.Default
  private Boolean available = true;

  @Column(name = "seller", nullable = false)
  private Long seller;

  @CreatedDate
  @Column(name = "registered_at", nullable = false, updatable = false)
  private LocalDateTime registeredAt;

  @Column(name = "sales_count", nullable = false)
  @Builder.Default
  private Long salesCount = 0L;

  @Column(name = "model_file_url", length = 500)
  private String modelFileUrl;

  @Column(name = "model_file_format", length = 10)
  @Builder.Default
  private String modelFileFormat = "GLB";

  @Column(name = "model_file_size")
  private Integer modelFileSize;
}
