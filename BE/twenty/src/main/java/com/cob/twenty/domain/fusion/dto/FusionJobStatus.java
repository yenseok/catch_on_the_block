package com.cob.twenty.domain.fusion.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FusionJobStatus {
    private String jobId;
    private String status; // PENDING, PROCESSING, GLB1_READY, GLB2_READY, WAITING_FOR_KEYPOINTS, PROCESSING_FUSION, COMPLETED, FAILED
    private String result; // Base64 encoded result GLB (when completed)
    private Long resultAnimalId; // ID of created UserAnimal (when completed)
    private String glb1Base64; // GLB1 data for frontend (when waiting for keypoints)
    private String glb2Base64; // GLB2 data for frontend (when waiting for keypoints)
    private boolean glb1Ready; // GLB1 conversion completed
    private boolean glb2Ready; // GLB2 conversion completed
    private String keypoints1Json; // Initial keypoints1 for frontend (when waiting for keypoints)
    private String keypoints2Json; // Initial keypoints2 for frontend (when waiting for keypoints)
    private String errorMessage; // Error message (when failed)
    private Long userId; // User ID for tracking
    private long createdAt;
    private long updatedAt;
}