package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AiGlbFusionRequest {
    private String glb1Base64;  // GLB1 Base64 (ID 기반 fusion용)
    private String glb2Base64;  // GLB2 Base64 (ID 기반 fusion용)
}