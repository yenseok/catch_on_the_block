package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiImageTo3dResponse {
    private String glb1Base64;      // 변환된 3D GLB1 Base64
    private String glb2Base64;      // 변환된 3D GLB2 Base64
}