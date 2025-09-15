package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FusionResponse {
    private String fusedGlbBase64; // Base64 encoded combined GLB data
    private Long fusedModelId; // ID of the newly saved combined model
}