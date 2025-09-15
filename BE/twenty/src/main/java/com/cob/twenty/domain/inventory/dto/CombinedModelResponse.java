package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CombinedModelResponse {
    private String combinedGlbBase64; // Base64 encoded combined GLB data
    private Long combinedModelId; // ID of the newly saved combined model
}
