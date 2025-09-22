package com.cob.twenty.domain.inventory.service;

import com.cob.twenty.common.animal.entity.AnimalImage;
import com.cob.twenty.common.animal.entity.UserAnimal;
import com.cob.twenty.common.animal.repository.AnimalImageRepository;
import com.cob.twenty.common.animal.repository.UserAnimalRepository;
import com.cob.twenty.domain.inventory.dto.AiFusionRequest;
import com.cob.twenty.domain.inventory.dto.AiFusionResponse;
import com.cob.twenty.domain.inventory.dto.FusionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryService {

    private static final String CONTENT_TYPE_GLB = "model/gltf-binary";

    @Qualifier("fastapiWebClient")
    private final WebClient fastapiWebClient;
    private final UserAnimalRepository userAnimalRepository;
    private final AnimalImageRepository animalImageRepository;
    private final com.cob.twenty.domain.unity.service.UnityAssetService unityAssetService;

    /** 파일 저장 루트 (기본: ./uploads) */
    @Value("${storage.root:./uploads}")
    private String storageRoot;

    @Transactional(readOnly = true)
    public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbFile(String fileName) {
        return fastapiWebClient.get()
                .uri("/models/{fileName}", fileName)
                .accept(MediaType.parseMediaType(CONTENT_TYPE_GLB))
                .retrieve()
                .toEntityFlux(DataBuffer.class);
    }

    @Transactional(readOnly = true)
    public byte[] getGlbFileAsBytes(String fileName) throws Exception {
        return fastapiWebClient.get()
                .uri("/models/{fileName}", fileName)
                .accept(MediaType.parseMediaType(CONTENT_TYPE_GLB))
                .retrieve()
                .bodyToMono(byte[].class)
                .block();
    }

    /** (1) 업로드된 GLB 2개를 바로 조합 — DB 저장 없이 결과만 반환 */
    @Transactional
    public Mono<FusionResponse> fuseFromRawGlbs(byte[] glb1, byte[] glb2) {
        if (glb1 == null || glb2 == null || glb1.length == 0 || glb2.length == 0) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "파일이 비어 있습니다."));
        }
        String b64_1 = Base64.getEncoder().encodeToString(glb1);
        String b64_2 = Base64.getEncoder().encodeToString(glb2);
        AiFusionRequest req = new AiFusionRequest(b64_1, b64_2, null, null); // 원시 GLB 업로드는 키포인트 없음

        return fastapiWebClient.post()
                .uri("/ai/fusion")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(req)
                .retrieve()
                .bodyToMono(AiFusionResponse.class)
                .map(aiRes -> new FusionResponse(aiRes.getFusedFbxBase64(), null));
    }

    /** (2) 기존: user_animals.id 2개로 조합 → 파일 저장 + DB 반영 */
    @Transactional
    public Mono<FusionResponse> fuseAnimalModels(Long animalId1, Long animalId2) {
        if (animalId1 == null || animalId2 == null || animalId1.equals(animalId2)) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "잘못된 요청: id가 없거나 동일합니다."));
        }

        Mono<UserAnimal> ua1 = Mono.fromCallable(() -> findUserAnimalOr404(animalId1))
                .subscribeOn(Schedulers.boundedElastic());
        Mono<UserAnimal> ua2 = Mono.fromCallable(() -> findUserAnimalOr404(animalId2))
                .subscribeOn(Schedulers.boundedElastic());

        return Mono.zip(ua1, ua2)
                .flatMap(tuple ->
                        Mono.fromCallable(() -> {
                                    String glb1 = readGlbAsBase64Strict(tuple.getT1().getAnimalImage());
                                    String glb2 = readGlbAsBase64Strict(tuple.getT2().getAnimalImage());
                                    return new AiFusionRequest(glb1, glb2, null, null); // ID 기반은 키포인트 없음
                                })
                                .subscribeOn(Schedulers.boundedElastic())
                                .flatMap(aiReq -> fastapiWebClient.post()
                                        .uri("/ai/fusion")
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .bodyValue(aiReq)
                                        .retrieve()
                                        .bodyToMono(AiFusionResponse.class))
                                .flatMap(aiRes -> Mono.fromCallable(() ->
                                                saveFusedAssetsAndLinkToUser(tuple.getT1().getUserId(), aiRes))
                                        .subscribeOn(Schedulers.boundedElastic()))
                );
    }

    // === helpers ===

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

    private FusionResponse saveFusedAssetsAndLinkToUser(Long ownerUserId, AiFusionResponse aiResponse) throws IOException {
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
                .contentType("model/gltf-binary")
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
                .animalImage(savedGlb)  // 기본적으로 GLB 파일 참조
                .isNft(false)
                .build();
        UserAnimal savedUA = userAnimalRepository.save(newUA);

        // 퓨전 결과로는 FBX Base64 반환 (Unity Asset 변환 전 단계)
        return new FusionResponse(fusedFbxBase64, savedUA.getId());
    }

    /** GLB 파일 업로드 및 저장 (파일 ID 반환) */
    @Transactional
    public String saveUploadedGlbFile(org.springframework.web.multipart.MultipartFile file, Long userId) throws IOException {
        // 파일 검증
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "파일이 비어있습니다.");
        }

        if (!file.getOriginalFilename().toLowerCase().endsWith(".glb")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GLB 파일만 업로드 가능합니다.");
        }

        // 사용자별 디렉토리 생성
        String fileId = UUID.randomUUID().toString();
        Path uploadDir = Paths.get(storageRoot, "uploads", String.valueOf(userId));
        Files.createDirectories(uploadDir);

        // 파일 저장
        String storedFileName = fileId + "_" + file.getOriginalFilename();
        Path filePath = uploadDir.resolve(storedFileName);
        file.transferTo(filePath.toFile());

        // DB에 메타데이터 저장
        AnimalImage animalImage = AnimalImage.builder()
                .storedFileName(storedFileName)
                .filePath(filePath.toString())
                .contentType(CONTENT_TYPE_GLB)
                .fileSize((int) file.getSize())
                .build();
        AnimalImage savedImage = animalImageRepository.save(animalImage);

        UserAnimal userAnimal = UserAnimal.builder()
                .userId(userId)
                .animalImage(savedImage)
                .isNft(false)
                .build();
        userAnimalRepository.save(userAnimal);

        log.info("GLB 파일 업로드 완료: fileId={}, originalName={}, size={}",
                fileId, file.getOriginalFilename(), file.getSize());

        return fileId;
    }

    /** FBX를 Unity Asset으로 변환하여 바이트 배열 반환 */
    @Transactional(readOnly = true)
    public byte[] convertFbxToUnityAssetAndGetBytes(String fileId, String assetType) throws IOException, InterruptedException {
        // fileId로 파일 찾기 (저장된 파일명에서 fileId 추출)
        Optional<AnimalImage> animalImageOpt = animalImageRepository.findAll().stream()
                .filter(img -> img.getStoredFileName().startsWith(fileId))
                .findFirst();

        if (animalImageOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "파일을 찾을 수 없습니다: " + fileId);
        }

        AnimalImage animalImage = animalImageOpt.get();
        Path fbxPath = Paths.get(animalImage.getFilePath());

        if (!Files.exists(fbxPath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "FBX 파일이 존재하지 않습니다: " + animalImage.getFilePath());
        }

        // FBX → Unity Asset 변환 (GLB→FBX 단계 제거됨)
        try {
            log.info("FBX → Unity Asset 변환 시작: fileId={}, fbxPath={}", fileId, fbxPath);

            // FBX → Unity Asset 변환
            com.cob.twenty.domain.unity.service.UnityAssetService.AssetType type =
                com.cob.twenty.domain.unity.service.UnityAssetService.AssetType.valueOf(assetType.toUpperCase());

            String unityAssetPath = unityAssetService.convertFbxToUnityAsset(fbxPath.toString(), type, 1L);

            // Unity Asset을 바이트 배열로 반환
            return unityAssetService.prepareAssetForDownload(unityAssetPath, type);

        } catch (Exception e) {
            log.error("Unity Asset 변환 중 오류 발생: fileId={}", fileId, e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Unity Asset 변환에 실패했습니다: " + e.getMessage());
        }
    }

    /** 업로드된 GLB를 바로 FBX Mock으로 처리하여 Unity Asset 변환 */
    @Transactional
    public byte[] convertUploadedGlbToUnityAsset(org.springframework.web.multipart.MultipartFile file, String assetType, Long userId)
            throws IOException, InterruptedException {

        // GLB 파일을 임시로 FBX처럼 처리 (Mock)
        String fileId = UUID.randomUUID().toString();
        Path tempDir = Paths.get(storageRoot, "temp", fileId);
        Files.createDirectories(tempDir);

        // GLB를 .fbx 확장자로 저장 (Mock)
        String fbxFileName = fileId + ".fbx";
        Path fbxPath = tempDir.resolve(fbxFileName);
        file.transferTo(fbxPath.toFile());

        log.info("GLB을 FBX로 Mock 처리: {}", fbxPath);

        // Unity Asset 변환
        com.cob.twenty.domain.unity.service.UnityAssetService.AssetType type =
            com.cob.twenty.domain.unity.service.UnityAssetService.AssetType.valueOf(assetType.toUpperCase());

        String unityAssetPath = unityAssetService.convertFbxToUnityAsset(fbxPath.toString(), type, userId);
        return unityAssetService.prepareAssetForDownload(unityAssetPath, type);
    }

}