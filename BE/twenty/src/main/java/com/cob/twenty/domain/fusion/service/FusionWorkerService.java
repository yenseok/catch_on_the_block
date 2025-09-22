package com.cob.twenty.domain.fusion.service;

import com.cob.twenty.common.animal.entity.AnimalImage;
import com.cob.twenty.common.animal.entity.UserAnimal;
import com.cob.twenty.common.animal.repository.AnimalImageRepository;
import com.cob.twenty.common.animal.repository.UserAnimalRepository;
import com.cob.twenty.domain.fusion.dto.FusionJobRequest;
import com.cob.twenty.domain.inventory.dto.AiFusionRequest;
import com.cob.twenty.domain.inventory.dto.AiFusionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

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

            AiFusionRequest aiRequest;

            if ("ID_BASED".equals(job.getRequestType())) {
                // ID 기반 처리
                UserAnimal ua1 = findUserAnimalOr404(job.getAnimalId1());
                UserAnimal ua2 = findUserAnimalOr404(job.getAnimalId2());

                String glb1 = readGlbAsBase64Strict(ua1.getAnimalImage());
                String glb2 = readGlbAsBase64Strict(ua2.getAnimalImage());

                aiRequest = new AiFusionRequest(glb1, glb2, null, null); // ID 기반은 키포인트 없음
            } else if ("UPLOAD_BASED".equals(job.getRequestType())) {
                // 업로드 기반 처리 - 키포인트 포함
                aiRequest = new AiFusionRequest(job.getGlbData1(), job.getGlbData2(), job.getKeypoints1Json(), job.getKeypoints2Json());
            } else {
                throw new IllegalArgumentException("Unknown request type: " + job.getRequestType());
            }

            // AI 융합 API 호출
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

            // 결과 저장 (ID_BASED인 경우만)
            Long resultAnimalId = null;
            if ("ID_BASED".equals(job.getRequestType())) {
                resultAnimalId = saveFusedAssetsAndLinkToUser(job.getUserId(), aiResponse);
            }

            // Update status to COMPLETED
            fusionQueueService.updateJobStatus(
                jobId,
                "COMPLETED",
                aiResponse.getFusedFbxBase64(),
                resultAnimalId,
                null
            );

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
}