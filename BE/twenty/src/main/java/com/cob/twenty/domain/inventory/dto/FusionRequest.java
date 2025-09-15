package com.cob.twenty.domain.inventory.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FusionRequest {
    private Long animalId1;
    private Long animalId2;
}
