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
    private String status; // PENDING, PROCESSING, COMPLETED, FAILED
    private String result; // Base64 encoded result GLB (when completed)
    private Long resultAnimalId; // ID of created UserAnimal (when completed)
    private String errorMessage; // Error message (when failed)
    private long createdAt;
    private long updatedAt;
}