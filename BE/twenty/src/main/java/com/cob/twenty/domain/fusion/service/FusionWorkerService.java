package com.cob.twenty.domain.fusion.service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import org.reactivestreams.Publisher;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;

import com.cob.twenty.common.animal.entity.AnimalImage;
import com.cob.twenty.common.animal.entity.UserAnimal;
import com.cob.twenty.common.animal.repository.AnimalImageRepository;
import com.cob.twenty.common.animal.repository.UserAnimalRepository;
import com.cob.twenty.domain.fusion.dto.FusionJobRequest;
import com.cob.twenty.domain.fusion.utils.GeminiApiUtil;
import com.cob.twenty.domain.inventory.dto.AiFusionResponse;
import com.cob.twenty.domain.inventory.dto.AiGlbFusionRequest;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import reactor.core.publisher.Mono;
import reactor.util.retry.Retry;

/**
 * FusionWorkerService
 * - 업로드/합성 외부 호출 안정화:
 *   1) WebClient in-memory buffer 상향(Bean에서)
 *   2) per-request timeout + 지수 백오프 재시도
 *   3) 적절한 Accept/ContentType 지정
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class FusionWorkerService {

    private static final String CONTENT_TYPE_GLB = "model/gltf-binary";
    private final GeminiApiUtil geminiApiUtil;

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

    // ====== Lifecycle ======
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

    // ====== Main Dispatch ======
    private void processFusionJob(FusionJobRequest job, int workerId) {
        String jobId = job.getJobId();
        log.info("Worker {} processing fusion job: {}", workerId, jobId);

        try {
            // Update status to PROCESSING
            fusionQueueService.updateJobStatus(jobId, "PROCESSING", null, null, null);

            switch (job.getRequestType()) {
                case "ID_BASED" -> processIdBasedFusion(job, jobId);
                case "IMAGE_BASED" -> processImageTo3dConversion(job, jobId);
                case "KEYPOINT_FUSION" -> processKeypointFusion(job, jobId);
                default -> throw new IllegalArgumentException("Unknown request type: " + job.getRequestType());
            }

            log.info("Worker {} completed fusion job: {}", workerId, jobId);
        } catch (Exception e) {
            log.error("Worker {} failed to process fusion job: {}", workerId, jobId, e);
            fusionQueueService.updateJobStatus(
                jobId, "FAILED", null, null, "Processing failed: " + e.getMessage()
            );
        }
    }

    // ====== Repositories / IO ======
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

        // GLB
        String glbFileName = "model.glb";
        Path glbPath = uploadDir.resolve(glbFileName);
        Files.write(glbPath, glbBytes);
        AnimalImage savedGlb = animalImageRepository.save(AnimalImage.builder()
            .storedFileName(glbFileName)
            .filePath(glbPath.toString())
            .contentType(CONTENT_TYPE_GLB)
            .fileSize(glbBytes.length)
            .build());

        // FBX
        String fbxFileName = "model.fbx";
        Path fbxPath = uploadDir.resolve(fbxFileName);
        Files.write(fbxPath, fbxBytes);
        AnimalImage savedFbx = animalImageRepository.save(AnimalImage.builder()
            .storedFileName(fbxFileName)
            .filePath(fbxPath.toString())
            .contentType("application/octet-stream")
            .fileSize(fbxBytes.length)
            .build());

        UserAnimal savedUA = userAnimalRepository.save(UserAnimal.builder()
            .userId(ownerUserId)
            .animalImage(savedGlb)
            .isNft(false)
            .build());

        return savedUA.getId();
    }

    // ====== Network: Retry & Timeout Helpers ======
    private boolean isTransient(Throwable t) {
        return t instanceof io.netty.handler.timeout.ReadTimeoutException
            || t instanceof java.net.ConnectException
            || t instanceof java.net.SocketTimeoutException
            || t instanceof org.springframework.web.reactive.function.client.WebClientRequestException
            || t instanceof java.util.concurrent.TimeoutException;
    }

    private <T> T withTimeoutAndRetry(Publisher<T> pub) {
        return Mono.from(pub)
            .timeout(Duration.ofMinutes(8)) // 전체 요청 완료 제한
            .retryWhen(
                Retry.backoff(3, Duration.ofSeconds(2))
                    .maxBackoff(Duration.ofSeconds(90))
                    .jitter(0.3)
                    .filter(this::isTransient)
            )
            .block();
    }

    // ====== External Calls (wrapped) ======
    private byte[] uploadImageToGlb(String jobId, byte[] imageBytes, String suffix) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("file", new ByteArrayResource(imageBytes) {
                @Override public String getFilename() { return jobId + "_" + suffix + ".png"; }
            })
            .contentType(MediaType.IMAGE_PNG);

        MultiValueMap<String, HttpEntity<?>> multipart = builder.build();

        return withTimeoutAndRetry(
            fastapiWebClient.post()
                .uri("/upload")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .accept(MediaType.APPLICATION_OCTET_STREAM)
                .body(BodyInserters.fromMultipartData(multipart))
                .retrieve()
                .onStatus(HttpStatusCode::isError, cr ->
                    cr.bodyToMono(String.class).defaultIfEmpty("")
                        .flatMap(b -> Mono.error(new RuntimeException("UPLOAD failed: " + cr.statusCode() + " " + b))))
                .bodyToMono(byte[].class)
        );
    }

    private byte[] callFusion(byte[] glb1, byte[] glb2, byte[] json1, byte[] json2,
        String filename1, String filename2) {

        MultipartBodyBuilder mp = new MultipartBodyBuilder();

        mp.part("glb1", new ByteArrayResource(glb1) { @Override public String getFilename(){ return filename1 + ".glb"; }})
            .contentType(MediaType.parseMediaType(CONTENT_TYPE_GLB));

        mp.part("glb2", new ByteArrayResource(glb2) { @Override public String getFilename(){ return filename2 + ".glb"; }})
            .contentType(MediaType.parseMediaType(CONTENT_TYPE_GLB));

        mp.part("json1", new ByteArrayResource(json1){ @Override public String getFilename(){ return filename1 + "_armature_points.json"; }})
            .contentType(MediaType.APPLICATION_JSON);

        mp.part("json2", new ByteArrayResource(json2){ @Override public String getFilename(){ return filename2 + "_armature_points.json"; }})
            .contentType(MediaType.APPLICATION_JSON);

        mp.part("filename1", filename1).contentType(MediaType.TEXT_PLAIN);
        mp.part("filename2", filename2).contentType(MediaType.TEXT_PLAIN);

        return withTimeoutAndRetry(
            fastapiWebClient.post()
                .uri("/fusion")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .accept(MediaType.APPLICATION_OCTET_STREAM)
                .body(BodyInserters.fromMultipartData(mp.build()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, cr ->
                    cr.bodyToMono(String.class).defaultIfEmpty("")
                        .flatMap(b -> Mono.error(new RuntimeException("FUSION failed: " + cr.statusCode() + " " + b))))
                .bodyToMono(byte[].class)
        );
    }

    private AiFusionResponse callAiFusion(AiGlbFusionRequest req) {
        return withTimeoutAndRetry(
            fastapiWebClient.post()
                .uri("/ai/fusion")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .bodyValue(req)
                .retrieve()
                .onStatus(HttpStatusCode::isError, cr ->
                    cr.bodyToMono(String.class).defaultIfEmpty("")
                        .flatMap(b -> Mono.error(new RuntimeException("AI FUSION failed: " + cr.statusCode() + " " + b))))
                .bodyToMono(AiFusionResponse.class)
        );
    }

    // ====== Flows ======
    private void processIdBasedFusion(FusionJobRequest job, String jobId) {
        try {
            UserAnimal ua1 = findUserAnimalOr404(job.getAnimalId1());
            UserAnimal ua2 = findUserAnimalOr404(job.getAnimalId2());

            String glb1 = readGlbAsBase64Strict(ua1.getAnimalImage());
            String glb2 = readGlbAsBase64Strict(ua2.getAnimalImage());

            AiGlbFusionRequest aiRequest = new AiGlbFusionRequest(glb1, glb2);

            AiFusionResponse aiResponse = callAiFusion(aiRequest);
            if (aiResponse == null) {
                throw new RuntimeException("AI fusion API returned null response");
            }

            Long resultAnimalId = saveFusedAssetsAndLinkToUser(job.getUserId(), aiResponse);

            fusionQueueService.updateJobStatus(
                jobId, "COMPLETED", aiResponse.getFusedFbxBase64(), resultAnimalId, null
            );
        } catch (Exception e) {
            throw new RuntimeException("ID-based fusion failed", e);
        }
    }

    private void processImageTo3dConversion(FusionJobRequest job, String jobId) {
        try {
            // 0) 원본 Base64
            String base64Img1 = job.getImageData1();
            String base64Img2 = job.getImageData2();

            // 1) Gemini API로 A-포즈 보정
            String posedImg1 = geminiApiUtil.reposeAnimal(base64Img1);
            String posedImg2 = geminiApiUtil.reposeAnimal(base64Img2);
            
            if (posedImg1 == null || posedImg1.startsWith("❌")) {
                throw new RuntimeException("Gemini reposeAnimal 실패 (image1): " + posedImg1);
            }
            if (posedImg2 == null || posedImg2.startsWith("❌")) {
                throw new RuntimeException("Gemini reposeAnimal 실패 (image2): " + posedImg2);
            }

            // 2) 보정된 Base64 → 바이너리 변환
            byte[] img1 = Base64.getDecoder().decode(posedImg1);
            byte[] img2 = Base64.getDecoder().decode(posedImg2);
            
            // 3) 각 이미지 → GLB 변환
            byte[] glb1 = uploadImageToGlb(jobId, img1, "1");
            if (glb1 == null || glb1.length == 0) {
                throw new RuntimeException("Image1 -> GLB returned empty body");
            }
            fusionQueueService.updateGlb1Ready(jobId, Base64.getEncoder().encodeToString(glb1));

            byte[] glb2 = uploadImageToGlb(jobId, img2, "2");
            if (glb2 == null || glb2.length == 0) {
                throw new RuntimeException("Image2 -> GLB returned empty body");
            }
            fusionQueueService.updateGlb2Ready(jobId, Base64.getEncoder().encodeToString(glb2));

            // 여기까지 완료되면 큐/프론트는 WAITING_FOR_KEYPOINTS 상태로 이어갈 수 있음

        } catch (Exception e) {
            throw new RuntimeException("Image-to-3D conversion failed", e);
        }
    }

    private void processKeypointFusion(FusionJobRequest job, String jobId) {
        try {
            String filename1 = jobId + "_1";
            String filename2 = jobId + "_2";

            byte[] glbBytes1  = Base64.getDecoder().decode(job.getGlbData1());
            byte[] glbBytes2  = Base64.getDecoder().decode(job.getGlbData2());
            byte[] jsonBytes1 = job.getKeypoints1Json().getBytes(StandardCharsets.UTF_8);
            byte[] jsonBytes2 = job.getKeypoints2Json().getBytes(StandardCharsets.UTF_8);

            byte[] fusedGlbBytes = callFusion(glbBytes1, glbBytes2, jsonBytes1, jsonBytes2, filename1, filename2);
            if (fusedGlbBytes == null || fusedGlbBytes.length == 0) {
                throw new RuntimeException("Fusion API returned empty body");
            }

            String fusedGlbBase64 = Base64.getEncoder().encodeToString(fusedGlbBytes);
            // 5) Base64로 DB/큐에 저장(필드명이 FBX였으면 GLB용 필드로 바꾸는 걸 권장)
            // String fusedGlbBase64 = Base64.getEncoder().encodeToString(fusedGlbBytes);

            // 6) 텍스처 합성 이미지
            String fuseTexBase64 = geminiApiUtil.fuseAnimal(job.getImageData1(), job.getImageData2());

            // 7) FastAPI /paint 호출
            byte[] texBytes = Base64.getDecoder().decode(fuseTexBase64);
            MultipartBodyBuilder paintMp = new MultipartBodyBuilder();

            paintMp.part("image_file", new ByteArrayResource(texBytes) {
                    @Override public String getFilename() { return jobId + "_tex.png"; }
                })
                .contentType(MediaType.IMAGE_PNG);

            fusionQueueService.updateJobStatus(jobId, "COMPLETED", fusedGlbBase64, null, null);
            paintMp.part("mesh_file", new ByteArrayResource(fusedGlbBytes) {
                    @Override public String getFilename() { return jobId + "_mesh.glb"; }
                })
                .contentType(MediaType.parseMediaType("model/gltf-binary"));

            byte[] paintedGlbBytes = fastapiWebClient.post()
                .uri("/paint")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(paintMp.build()))
                .retrieve()
                .bodyToMono(byte[].class)
                .block();

            if (paintedGlbBytes == null || paintedGlbBytes.length == 0) {
                throw new RuntimeException("Paint API returned empty body");
            }

            String paintedGlbBase64 = Base64.getEncoder().encodeToString(paintedGlbBytes);

            // 8) 최종 완료 업데이트 (painted 결과 저장)
            fusionQueueService.updateJobStatus(
                jobId,
                "COMPLETED",
                paintedGlbBase64,
                null,
                null
            );

        } catch (Exception e) {
            throw new RuntimeException("Keypoint fusion failed", e);
        }
    }
}
