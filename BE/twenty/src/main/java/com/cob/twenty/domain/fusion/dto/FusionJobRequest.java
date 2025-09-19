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
    private String requestType; // "ID_BASED" or "UPLOAD_BASED"
    private String glbData1; // Base64 encoded GLB data (for upload-based)
    private String glbData2; // Base64 encoded GLB data (for upload-based)
    private String keypoints1Json; // GLB1의 키포인트 JSON (for upload-based)
    private String keypoints2Json; // GLB2의 키포인트 JSON (for upload-based)
    private Long userId;
}