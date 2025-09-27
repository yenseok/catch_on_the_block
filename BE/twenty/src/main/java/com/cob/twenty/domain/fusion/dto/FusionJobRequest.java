package com.cob.twenty.domain.fusion.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FusionJobRequest {
    private String jobId;
    private Long animalId1;
    private Long animalId2;
    private String requestType; // "ID_BASED", "IMAGE_BASED", "KEYPOINT_FUSION"
    private String imageData1; // Base64 encoded 2D image data (for image-based)
    private String imageData2; // Base64 encoded 2D image data (for image-based)
    private String glbData1; // Base64 encoded GLB data (for legacy upload-based)
    private String glbData2; // Base64 encoded GLB data (for legacy upload-based)
    private String keypoints1Json; // 키포인트 JSON (for keypoint fusion)
    private String keypoints2Json; // 키포인트 JSON (for keypoint fusion)
    private Long userId;
}