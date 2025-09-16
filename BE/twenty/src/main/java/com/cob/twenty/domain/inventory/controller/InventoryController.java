package com.cob.twenty.domain.inventory.controller;

import com.cob.twenty.domain.inventory.dto.FusionRequest;
import com.cob.twenty.domain.inventory.dto.FusionResponse;
import com.cob.twenty.domain.inventory.service.InventoryService;
import com.cob.twenty.domain.fusion.dto.AsyncFusionResponse;
import com.cob.twenty.domain.fusion.dto.FusionJobStatus;
import com.cob.twenty.domain.fusion.service.FusionQueueService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;
    private final FusionQueueService fusionQueueService;

    /** GLB 다운로드 */
    @GetMapping("/{fileName}")
    public ResponseEntity<byte[]> getGlbModel(@PathVariable String fileName) {
        try {
            byte[] glbData = inventoryService.getGlbFileAsBytes(fileName);
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("model/gltf-binary"))
                    .header("Content-Disposition", "attachment; filename=" + fileName)
                    .body(glbData);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    /** 테스트 엔드포인트 */
    @GetMapping("/test")
    public String test() {
        return "InventoryController is working!";
    }

    /** ID 기반 조합 (비동기) */
    @PostMapping("/fusion")
    public ResponseEntity<AsyncFusionResponse> fuseByIds(@RequestBody FusionRequest request) {
        // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
        Long userId = 1L;

        String jobId = fusionQueueService.submitFusionJob(
            request.getAnimalId1(),
            request.getAnimalId2(),
            userId
        );

        AsyncFusionResponse response = new AsyncFusionResponse(
            jobId,
            "Fusion job submitted successfully",
            "/api/inventory/fusion/status/" + jobId
        );

        return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
    }

    /** GLB 업로드 기반 간소화 조합 (비동기) */
    @PostMapping(value = "/fusion/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AsyncFusionResponse> fuseFromUpload(
            @RequestPart("glb1") MultipartFile glb1,
            @RequestPart("glb2") MultipartFile glb2
    ) {
        try {
            // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
            Long userId = 1L;

            String glbData1 = Base64.getEncoder().encodeToString(glb1.getBytes());
            String glbData2 = Base64.getEncoder().encodeToString(glb2.getBytes());

            String jobId = fusionQueueService.submitFusionJobFromUpload(
                glbData1,
                glbData2,
                userId
            );

            AsyncFusionResponse response = new AsyncFusionResponse(
                jobId,
                "Upload-based fusion job submitted successfully",
                "/api/inventory/fusion/status/" + jobId
            );

            return ResponseEntity.status(HttpStatus.ACCEPTED).body(response);
        } catch (IOException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    /** 작업 상태 조회 */
    @GetMapping("/fusion/status/{jobId}")
    public ResponseEntity<FusionJobStatus> getFusionStatus(@PathVariable String jobId) {
        FusionJobStatus status = fusionQueueService.getJobStatus(jobId);
        if (status == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(status);
    }
}