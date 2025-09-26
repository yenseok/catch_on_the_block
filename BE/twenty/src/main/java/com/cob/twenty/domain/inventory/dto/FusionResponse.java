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
    private String fusedFbxBase64; // Base64로 인코딩된 조합 결과
    private Long fusedModelId;     // user_animals.id (저장된 경우)
}
