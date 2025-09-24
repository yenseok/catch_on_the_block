package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiKeypointFusionRequest {
    private String glb1Base64;      // GLB1 Base64
    private String keypoints1Json;  // 수정된 키포인트 JSON1
    private String glb2Base64;      // GLB2 Base64
    private String keypoints2Json;  // 수정된 키포인트 JSON2
}