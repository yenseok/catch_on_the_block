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

    /** GLB 업로드 기반 간소화 조합 (비동기) - 키포인트 포함 */
    @PostMapping(value = "/fusion/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AsyncFusionResponse> fuseFromUpload(
            @RequestPart("glb1") MultipartFile glb1,
            @RequestPart("glb2") MultipartFile glb2,
            @RequestPart("keypoints1") String keypoints1Json,
            @RequestPart("keypoints2") String keypoints2Json
    ) {
        try {
            // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
            Long userId = 1L;

            String glbData1 = Base64.getEncoder().encodeToString(glb1.getBytes());
            String glbData2 = Base64.getEncoder().encodeToString(glb2.getBytes());

            String jobId = fusionQueueService.submitFusionJobFromUpload(
                glbData1,
                glbData2,
                keypoints1Json,
                keypoints2Json,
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

    /** GLB를 Unity Asset으로 변환하여 다운로드 */
    @GetMapping("/download/unity/{fileId}")
    public ResponseEntity<byte[]> downloadUnityAsset(
            @PathVariable String fileId,
            @RequestParam(defaultValue = "unitypackage") String type) {
        try {
            byte[] unityAssetData = inventoryService.convertFbxToUnityAssetAndGetBytes(fileId, type);

            String filename = getAssetFileName(type);
            String contentType = getAssetContentType(type);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header("Content-Disposition", "attachment; filename=" + filename)
                    .body(unityAssetData);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    private String getAssetFileName(String type) {
        switch (type.toLowerCase()) {
            case "unitypackage":
                return "converted.unitypackage";
            case "upm":
                return "upm-package.zip";
            case "bundle":
                return "converted.assetbundle";
            default:
                return "converted.unitypackage";
        }
    }

    private String getAssetContentType(String type) {
        switch (type.toLowerCase()) {
            case "upm":
                return "application/zip";
            default:
                return "application/octet-stream";
        }
    }

    /** GLB 업로드 후 바로 Unity Asset으로 변환하여 다운로드 */
    @PostMapping(value = "/convert", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<byte[]> convertGlbToUnityAsset(
            @RequestPart("file") MultipartFile file,
            @RequestParam(defaultValue = "unitypackage") String type) {
        try {
            // TODO: 실제로는 인증된 사용자 ID를 사용해야 함
            Long userId = 1L;

            byte[] unityAssetData = inventoryService.convertUploadedGlbToUnityAsset(file, type, userId);

            String filename = getAssetFileName(type);
            String contentType = getAssetContentType(type);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header("Content-Disposition", "attachment; filename=" + filename)
                    .body(unityAssetData);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}