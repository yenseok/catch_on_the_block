package com.cob.twenty.domain.fusion.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AsyncFusionResponse {
    private String jobId;
    private String message;
    private String statusUrl;
}