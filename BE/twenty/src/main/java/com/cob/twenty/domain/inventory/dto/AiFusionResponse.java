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
    private String fusedFbxBase64;  // GLB → FBX로 변경
    private String fusionId;        // 퓨전 작업 ID
    private Double processingTime;  // 처리 시간
}
