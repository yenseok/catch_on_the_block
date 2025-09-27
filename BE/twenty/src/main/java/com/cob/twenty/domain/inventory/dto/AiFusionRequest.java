package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiFusionRequest {
    private String image1Base64;  // 2D 이미지1 Base64
    private String image2Base64;  // 2D 이미지2 Base64
}
