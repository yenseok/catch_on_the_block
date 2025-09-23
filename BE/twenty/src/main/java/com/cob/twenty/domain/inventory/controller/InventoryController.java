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
import java.util.Map;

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

    /** 2D 이미지 업로드 기반 조합 (비동기) */
    @PostMapping(value = "/fusion/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AsyncFusionResponse> fuseFromUpload(
            @RequestPart("image1") MultipartFile image1,
            @RequestPart("image2") MultipartFile image2
    ) {
        try {
            // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
            Long userId = 1L;

            // 2D 이미지를 Base64로 인코딩
            String imageData1 = Base64.getEncoder().encodeToString(image1.getBytes());
            String imageData2 = Base64.getEncoder().encodeToString(image2.getBytes());

            String jobId = fusionQueueService.submitFusionJobFromImages(
                imageData1,
                imageData2,
                userId
            );

            AsyncFusionResponse response = new AsyncFusionResponse(
                jobId,
                "Image-based fusion job submitted successfully",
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

    /** 수정된 키포인트로 2단계 합성 시작 */
    @PostMapping("/fusion/keypoints/{jobId}")
    public ResponseEntity<String> submitKeypointFusion(
            @PathVariable String jobId,
            @RequestBody Map<String, String> keypointData
    ) {
        try {
            String keypoints1Json = keypointData.get("keypoints1Json");
            String keypoints2Json = keypointData.get("keypoints2Json");

            if (keypoints1Json == null || keypoints2Json == null) {
                return ResponseEntity.badRequest().body("keypoints1Json and keypoints2Json are required");
            }

            fusionQueueService.processKeypointFusion(jobId, keypoints1Json, keypoints2Json);
            return ResponseEntity.ok("Keypoint fusion started successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to start keypoint fusion: " + e.getMessage());
        }
    }

    /** GLB 단순 업로드 (ID 발급) */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<String> uploadGlb(@RequestPart("file") MultipartFile file) {
        try {
            // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
            Long userId = 1L;

            String fileId = inventoryService.saveUploadedGlbFile(file, userId);
            return ResponseEntity.ok(fileId);
        } catch (Exception e) {
            e.printStackTrace(); // 콘솔에 에러 출력
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body("업로드 실패: " + e.getMessage()); // 에러 메시지를 그대로 응답
        }
    }

    /** FBX 파일 다운로드 */
    @GetMapping("/fusion/download/{jobId}")
    public ResponseEntity<byte[]> downloadFusedFbx(@PathVariable String jobId) {
        try {
            FusionJobStatus status = fusionQueueService.getJobStatus(jobId);

            if (status == null) {
                return ResponseEntity.notFound().build();
            }

            if (!"COMPLETED".equals(status.getStatus()) || status.getResult() == null) {
                return ResponseEntity.badRequest().build();
            }

            byte[] fbxData = Base64.getDecoder().decode(status.getResult());

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header("Content-Disposition", "attachment; filename=fused_model.fbx")
                    .body(fbxData);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}