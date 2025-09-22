package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiFusionResponse {
    private String fusedGlbBase64;  // GLB 파일 Base64
    private String fusedFbxBase64;  // FBX 파일 Base64
    private String fusionId;        // 퓨전 작업 ID
    private Double processingTime;  // 처리 시간
}
