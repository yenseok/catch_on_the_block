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
    private String keypoints1Json;  // 수정된 키포인트 JSON1
    private String keypoints2Json;  // 수정된 키포인트 JSON2
}