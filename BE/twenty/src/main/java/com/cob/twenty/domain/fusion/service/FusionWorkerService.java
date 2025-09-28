package com.cob.twenty.domain.fusion.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

import com.cob.twenty.common.animal.entity.AnimalImage;
import com.cob.twenty.common.animal.entity.UserAnimal;
import com.cob.twenty.common.animal.repository.AnimalImageRepository;
import com.cob.twenty.common.animal.repository.UserAnimalRepository;
import com.cob.twenty.domain.fusion.dto.FusionJobRequest;
import com.cob.twenty.domain.inventory.dto.AiFusionResponse;
import com.cob.twenty.domain.inventory.dto.AiGlbFusionRequest;
import com.cob.twenty.domain.inventory.dto.AiKeypointFusionRequest;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class FusionWorkerService {

    private static final String CONTENT_TYPE_GLB = "model/gltf-binary";

    @Qualifier("fastapiWebClient")
    private final WebClient fastapiWebClient;
    private final FusionQueueService fusionQueueService;
    private final UserAnimalRepository userAnimalRepository;
    private final AnimalImageRepository animalImageRepository;

    @Value("${storage.root:./uploads}")
    private String storageRoot;

    @Value("${fusion.worker.threads:2}")
    private int workerThreads;

    private ExecutorService executorService;
    private volatile boolean running = true;

    @PostConstruct
    public void startWorkers() {
        executorService = Executors.newFixedThreadPool(workerThreads);

        for (int i = 0; i < workerThreads; i++) {
            final int workerId = i;
            executorService.submit(() -> {
                log.info("Fusion worker {} started", workerId);
                while (running) {
                    try {
                        FusionJobRequest job = fusionQueueService.takeJob();
                        processFusionJob(job, workerId);
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                        log.info("Fusion worker {} interrupted", workerId);
                        break;
                    } catch (Exception e) {
                        log.error("Error in fusion worker {}", workerId, e);
                    }
                }
                log.info("Fusion worker {} stopped", workerId);
            });
        }

        log.info("Started {} fusion workers", workerThreads);
    }

    @PreDestroy
    public void stopWorkers() {
        running = false;
        if (executorService != null) {
            executorService.shutdown();
            log.info("Fusion workers shutdown");
        }
    }

    private void processFusionJob(FusionJobRequest job, int workerId) {
        String jobId = job.getJobId();
        log.info("Worker {} processing fusion job: {}", workerId, jobId);

        try {
            // Update status to PROCESSING
            fusionQueueService.updateJobStatus(jobId, "PROCESSING", null, null, null);

            if ("ID_BASED".equals(job.getRequestType())) {
                // ID 기반 처리 (기존 로직 유지)
                processIdBasedFusion(job, jobId);
            } else if ("IMAGE_BASED".equals(job.getRequestType())) {
                // 이미지 기반 처리 - 1단계: 이미지 → 3D 변환
                processImageTo3dConversion(job, jobId);
            } else if ("KEYPOINT_FUSION".equals(job.getRequestType())) {
                // 키포인트 기반 처리 - 2단계: 키포인트 → 합성
                processKeypointFusion(job, jobId);
            } else {
                throw new IllegalArgumentException("Unknown request type: " + job.getRequestType());
            }

            log.info("Worker {} completed fusion job: {}", workerId, jobId);

        } catch (Exception e) {
            log.error("Worker {} failed to process fusion job: {}", workerId, jobId, e);

            // Update status to FAILED
            fusionQueueService.updateJobStatus(
                jobId,
                "FAILED",
                null,
                null,
                "Processing failed: " + e.getMessage()
            );
        }
    }

    private UserAnimal findUserAnimalOr404(Long id) {
        return userAnimalRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "user_animal not found: " + id));
    }

    private String readGlbAsBase64Strict(AnimalImage img) throws IOException {
        if (img == null || img.getFilePath() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GLB 경로가 없습니다.");
        }
        Path p = Paths.get(img.getFilePath());
        if (!Files.exists(p)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "GLB 파일 미존재: " + img.getFilePath());
        }
        byte[] bytes = Files.readAllBytes(p);
        return Base64.getEncoder().encodeToString(bytes);
    }

    @Transactional
    public Long saveFusedAssetsAndLinkToUser(Long ownerUserId, AiFusionResponse aiResponse) throws IOException {
        String fusedGlbBase64 = aiResponse.getFusedGlbBase64();
        String fusedFbxBase64 = aiResponse.getFusedFbxBase64();

        byte[] glbBytes = Base64.getDecoder().decode(fusedGlbBase64);
        byte[] fbxBytes = Base64.getDecoder().decode(fusedFbxBase64);

        Path uploadDir = Paths.get(storageRoot, "animals", String.valueOf(ownerUserId), "fusion_" + UUID.randomUUID());
        Files.createDirectories(uploadDir);

        // GLB 파일 저장
        String glbFileName = "model.glb";
        Path glbPath = uploadDir.resolve(glbFileName);
        Files.write(glbPath, glbBytes);

        AnimalImage glbRow = AnimalImage.builder()
                .storedFileName(glbFileName)
                .filePath(glbPath.toString())
                .contentType(CONTENT_TYPE_GLB)
                .fileSize(glbBytes.length)
                .build();
        AnimalImage savedGlb = animalImageRepository.save(glbRow);

        // FBX 파일 저장
        String fbxFileName = "model.fbx";
        Path fbxPath = uploadDir.resolve(fbxFileName);
        Files.write(fbxPath, fbxBytes);

        AnimalImage fbxRow = AnimalImage.builder()
                .storedFileName(fbxFileName)
                .filePath(fbxPath.toString())
                .contentType("application/octet-stream")
                .fileSize(fbxBytes.length)
                .build();
        AnimalImage savedFbx = animalImageRepository.save(fbxRow);

        UserAnimal newUA = UserAnimal.builder()
                .userId(ownerUserId)
                .animalImage(savedGlb)
                .isNft(false)
                .build();
        UserAnimal savedUA = userAnimalRepository.save(newUA);

        return savedUA.getId();
    }

    private void processIdBasedFusion(FusionJobRequest job, String jobId) {
        try {
            UserAnimal ua1 = findUserAnimalOr404(job.getAnimalId1());
            UserAnimal ua2 = findUserAnimalOr404(job.getAnimalId2());

            String glb1 = readGlbAsBase64Strict(ua1.getAnimalImage());
            String glb2 = readGlbAsBase64Strict(ua2.getAnimalImage());

            AiGlbFusionRequest aiRequest = new AiGlbFusionRequest(glb1, glb2);

            AiFusionResponse aiResponse = fastapiWebClient.post()
                    .uri("/ai/fusion")
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(aiRequest)
                    .retrieve()
                    .bodyToMono(AiFusionResponse.class)
                    .block();

            if (aiResponse == null) {
                throw new RuntimeException("AI fusion API returned null response");
            }

            Long resultAnimalId = saveFusedAssetsAndLinkToUser(job.getUserId(), aiResponse);

            fusionQueueService.updateJobStatus(
                jobId,
                "COMPLETED",
                aiResponse.getFusedFbxBase64(),
                resultAnimalId,
                null
            );
        } catch (Exception e) {
            throw new RuntimeException("ID-based fusion failed", e);
        }
    }

    private void processImageTo3dConversion(FusionJobRequest job, String jobId) {
        try {
            // ---- 1. 첫 번째 이미지 ----
            byte[] imageBytes1 = Base64.getDecoder().decode(job.getImageData1());

            MultipartBodyBuilder builder1 = new MultipartBodyBuilder();
            builder1.part("file", new ByteArrayResource(imageBytes1) {
                        @Override
                        public String getFilename() {
                            return jobId + "_1.png";
                        }
                    })
                    .contentType(MediaType.IMAGE_PNG);

            byte[] glbBytes1 = fastapiWebClient.post()
                    .uri("/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .bodyValue(builder1.build())
                    .retrieve()
                    .bodyToMono(byte[].class)
                    .block();

            if (glbBytes1 == null) {
                throw new RuntimeException("AI image-to-3d API returned null response for image1");
            }

            // GLB1 완성 즉시 프론트에 전달
            String glbBase64_1 = Base64.getEncoder().encodeToString(glbBytes1);
            fusionQueueService.updateGlb1Ready(jobId, glbBase64_1);

            // ---- 2. 두 번째 이미지 ----
            byte[] imageBytes2 = Base64.getDecoder().decode(job.getImageData2());

            MultipartBodyBuilder builder2 = new MultipartBodyBuilder();
            builder2.part("file", new ByteArrayResource(imageBytes2) {
                        @Override
                        public String getFilename() {
                            return jobId + "_2.png";
                        }
                    })
                    .contentType(MediaType.IMAGE_PNG);

            byte[] glbBytes2 = fastapiWebClient.post()
                    .uri("/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .bodyValue(builder2.build())
                    .retrieve()
                    .bodyToMono(byte[].class)
                    .block();

            if (glbBytes2 == null) {
                throw new RuntimeException("AI image-to-3d API returned null response for image2");
            }

            // GLB2 완성 시 프론트에 전달 (둘 다 완성되면 WAITING_FOR_KEYPOINTS로 변경)
            String glbBase64_2 = Base64.getEncoder().encodeToString(glbBytes2);
            fusionQueueService.updateGlb2Ready(jobId, glbBase64_2);

        } catch (Exception e) {
            throw new RuntimeException("Image-to-3D conversion failed", e);
        }
    }

    private void processKeypointFusion(FusionJobRequest job, String jobId) {
        try {
            // 1) 파일명 (FastAPI /fusion이 filename1/2로 받음)
            String filename1 = jobId + "_1";
            String filename2 = jobId + "_2";
            
            // 2) 바디 구성용 바이너리 준비
            //    - GLB들은 Base64로 갖고 있었다고 가정(문자열 → 바이트)
            //    - 키포인트 JSON은 UTF-8 바이트
            byte[] glbBytes1  = Base64.getDecoder().decode(job.getGlbData1());
            byte[] glbBytes2  = Base64.getDecoder().decode(job.getGlbData2());
            byte[] jsonBytes1 = job.getKeypoints1Json().getBytes(StandardCharsets.UTF_8);
            byte[] jsonBytes2 = job.getKeypoints2Json().getBytes(StandardCharsets.UTF_8);

            // 3) 멀티파트 빌더
            MultipartBodyBuilder mp = new MultipartBodyBuilder();

            // (a) glb1
            mp.part("glb1", new ByteArrayResource(glbBytes1) {
                    @Override public String getFilename() { return filename1 + ".glb"; }
                })
            .contentType(MediaType.parseMediaType("model/gltf-binary"));

            // (b) glb2
            mp.part("glb2", new ByteArrayResource(glbBytes2) {
                    @Override public String getFilename() { return filename2 + ".glb"; }
                })
            .contentType(MediaType.parseMediaType("model/gltf-binary"));

            // (c) json1
            mp.part("json1", new ByteArrayResource(jsonBytes1) {
                    @Override public String getFilename() { return filename1 + "_armature_points.json"; }
                })
            .contentType(MediaType.APPLICATION_JSON);

            // (d) json2
            mp.part("json2", new ByteArrayResource(jsonBytes2) {
                    @Override public String getFilename() { return filename2 + "_armature_points.json"; }
                })
            .contentType(MediaType.APPLICATION_JSON);

            // (e) 텍스트 필드(폼 데이터)
            mp.part("filename1", filename1).contentType(MediaType.TEXT_PLAIN);
            mp.part("filename2", filename2).contentType(MediaType.TEXT_PLAIN);

            // 4) 호출: FastAPI /fusion 은 FileResponse(GLB bytes)를 반환
            byte[] fusedGlbBytes = fastapiWebClient.post()
                .uri("/fusion")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(mp.build()))
                .retrieve()
                .bodyToMono(byte[].class)
                .block();

            if (fusedGlbBytes == null || fusedGlbBytes.length == 0) {
                throw new RuntimeException("Fusion API returned empty body");
            }

            // 5) Base64로 DB/큐에 저장(필드명이 FBX였으면 GLB용 필드로 바꾸는 걸 권장)
            String fusedGlbBase64 = Base64.getEncoder().encodeToString(fusedGlbBytes);

            fusionQueueService.updateJobStatus(
                jobId,
                "COMPLETED",
                fusedGlbBase64,
                null,
                null
            );

        } catch (Exception e) {
            throw new RuntimeException("Keypoint fusion failed", e);
        }
    }
}
