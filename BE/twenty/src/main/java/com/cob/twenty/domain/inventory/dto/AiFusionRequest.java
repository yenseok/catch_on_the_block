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
    private String glb1Base64;
    private String glb2Base64;
    private String keypoints1Json;  // GLB1의 키포인트 JSON
    private String keypoints2Json;  // GLB2의 키포인트 JSON
}
