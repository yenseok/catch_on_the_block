package com.cob.twenty.domain.inventory.controller;

import java.io.IOException;
import java.util.Base64;
import java.util.Map;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

import com.cob.twenty.domain.fusion.dto.AsyncFusionResponse;
import com.cob.twenty.domain.fusion.dto.FusionJobStatus;
import com.cob.twenty.domain.fusion.service.FusionQueueService;
import com.cob.twenty.domain.fusion.utils.GeminiApiUtil;
import com.cob.twenty.domain.inventory.dto.FusionRequest;
import com.cob.twenty.domain.inventory.service.InventoryService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;
    private final FusionQueueService fusionQueueService;
    private final GeminiApiUtil geminiApiUtil;
    @Qualifier("fastapiWebClient")
    private final WebClient fastapiWebClient;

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

    @PostMapping(
        value = "/fusion/gemini",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE,
        produces = "model/gltf-binary"
    )
    public ResponseEntity<byte[]> fuseByIdsWithGemini(
            @RequestPart("image1") MultipartFile image1,
            @RequestPart("image2") MultipartFile image2
    ) {
        try {
            // 0) 입력 이미지를 Base64로 바꿔 Gemini 호출
            String imageData1 = Base64.getEncoder().encodeToString(image1.getBytes());
            String imageData2 = Base64.getEncoder().encodeToString(image2.getBytes());

            // 1) Gemini로 두 동물 무늬/특징을 합성
            String fusedImageBase64 = geminiApiUtil.fuseAnimal(imageData1, imageData2);

            // 2) (선택) Gemini로 A-포즈로 리포즈
            String aPoseImageBase64 = geminiApiUtil.reposeAnimal(fusedImageBase64);
            // 필요 시 fusedImageBase64를 그대로 써도 되지만, 요청은 aPose를 사용한다고 했으므로 aPose 사용
            byte[] aPosePng = Base64.getDecoder().decode(aPoseImageBase64);

            // 3) FastAPI /upload 로 A-포즈 이미지를 보내 3D 메쉬(GLB) 획득
            MultipartBodyBuilder uploadBuilder = new MultipartBodyBuilder();
            uploadBuilder
                .part("file", new ByteArrayResource(aPosePng) {
                    @Override public String getFilename() { return "a_pose.png"; }
                })
                .header("Content-Disposition", "form-data; name=file; filename=a_pose.png")
                .contentType(MediaType.IMAGE_PNG);

            byte[] glbBytes = fastapiWebClient.post()
                    .uri("/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(BodyInserters.fromMultipartData(uploadBuilder.build()))
                    .retrieve()
                    .bodyToMono(byte[].class)
                    .block();

            if (glbBytes == null || glbBytes.length == 0) {
                throw new IllegalStateException("FastAPI /upload returned empty GLB bytes");
            }

            // 4) FastAPI /paint 로 (A-포즈 이미지 + 방금 받은 GLB) 전송 → 텍스처 포함 GLB 획득
            MultipartBodyBuilder paintBuilder = new MultipartBodyBuilder();
            paintBuilder
                .part("image_file", new ByteArrayResource(aPosePng) {
                    @Override public String getFilename() { return "a_pose.png"; }
                })
                .header("Content-Disposition", "form-data; name=image_file; filename=a_pose.png")
                .contentType(MediaType.IMAGE_PNG);

            paintBuilder
                .part("mesh_file", new ByteArrayResource(glbBytes) {
                    @Override public String getFilename() { return "mesh.glb"; }
                })
                .header("Content-Disposition", "form-data; name=mesh_file; filename=mesh.glb")
                .contentType(MediaType.parseMediaType("model/gltf-binary"));

            byte[] texturedGlb = fastapiWebClient.post()
                    .uri("/paint")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(BodyInserters.fromMultipartData(paintBuilder.build()))
                    .retrieve()
                    .bodyToMono(byte[].class)
                    .block();

            if (texturedGlb == null || texturedGlb.length == 0) {
                throw new IllegalStateException("FastAPI /paint returned empty GLB bytes");
            }

            // 5) 최종 결과(텍스처 포함 GLB) 바이너리로 바로 반환
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("model/gltf-binary"))
                    .header("Content-Disposition", "attachment; filename=\"fused_textured.glb\"")
                    .body(texturedGlb);

        } catch (IOException e) {
            throw new RuntimeException("Failed to read input images", e);
        } catch (Exception e) {
            // 필요하다면 더 정교한 예외 매핑
            throw new RuntimeException("Fusion with Gemini failed", e);
        }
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

            // Gemini API를 사용하여 A-포즈 이미지 생성 (선택 사항)
            String aPoseImage1 = geminiApiUtil.reposeAnimal(imageData1);
            String aPoseImage2 = geminiApiUtil.reposeAnimal(imageData2);

            String jobId = fusionQueueService.submitFusionJobFromImages(
                aPoseImage1, // imageData1,
                aPoseImage2, // imageData2,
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