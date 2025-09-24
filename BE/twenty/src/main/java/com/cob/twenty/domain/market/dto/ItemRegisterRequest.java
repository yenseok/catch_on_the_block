package com.cob.twenty.domain.market.dto;

import com.cob.twenty.domain.market.entity.Item;
import jakarta.persistence.Column;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ItemRegisterRequest {

  @NotBlank(message = "상품명은 필수입니다.")
  @Size(max = 100, message = "상품명은 100자를 초과할 수 없습니다.")
  private String name;

  @Size(max = 1000, message = "상품 설명은 1000자를 초과할 수 없습니다.")
  private String explanation;

  @NotNull(message = "판매자 ID는 필수입니다.")
  private Long sellerId;

  @NotBlank(message = "3D 모델 파일 URL은 필수입니다.")
  @Size(max = 500, message = "3D 모델 파일 URL은 500자를 초과할 수 없습니다.")
  private String modelFileUrl;

  @Builder.Default
  private String modelFileFormat = "GLB";

  public Item toEntity(){
    return Item.builder()
        .name(this.getName())
        .explanation(this.getExplanation())
        .sellerId(this.getSellerId())
        .modelFileUrl(this.getModelFileUrl())
        .modelFileFormat(this.getModelFileFormat())
        .build();
  }


}
