package com.cob.twenty.domain.inventory.service;

import com.cob.twenty.common.animal.entity.AnimalModel;
import com.cob.twenty.common.animal.repository.AnimalModelRepository;
import com.cob.twenty.domain.inventory.dto.AiFusionRequest;
import com.cob.twenty.domain.inventory.dto.AiFusionResponse;
import com.cob.twenty.domain.inventory.dto.FusionResponse;
import org.springframework.beans.factory.annotation.Qualifier;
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

@Service
public class InventoryService {

    private final WebClient fastapiWebClient;
    private final AnimalModelRepository animalModelRepository;

    public InventoryService(@Qualifier("fastapiWebClient") WebClient fastapiWebClient,
                            AnimalModelRepository animalModelRepository) {
        this.fastapiWebClient = fastapiWebClient;
        this.animalModelRepository = animalModelRepository;
    }

    @Transactional(readOnly = true)
    public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbFile(String fileName) {
        return fastapiWebClient.get()
                .uri("/models/{fileName}", fileName)
                .accept(MediaType.parseMediaType("model/gltf-binary"))
                .retrieve()
                .toEntityFlux(DataBuffer.class);
    }

    @Transactional
    public Mono<FusionResponse> fuseAnimalModels(Long animalId1, Long animalId2) {
        if (animalId1 == null || animalId2 == null || animalId1.equals(animalId2)) {
            return Mono.error(new ResponseStatusException(HttpStatus.BAD_REQUEST, "잘못된 요청"));
        }

        Mono<AnimalModel> m1 = Mono.fromCallable(() -> findAnimalOr404(animalId1))
                .subscribeOn(Schedulers.boundedElastic());

        Mono<AnimalModel> m2 = Mono.fromCallable(() -> findAnimalOr404(animalId2))
                .subscribeOn(Schedulers.boundedElastic());

        return Mono.zip(m1, m2)
                .flatMap(tuple -> Mono.fromCallable(() -> {
                    String glb1Base64 = encodeGlbFileToBase64(tuple.getT1().getGlbFilePath());
                    String glb2Base64 = encodeGlbFileToBase64(tuple.getT2().getGlbFilePath());
                    return new AiFusionRequest(glb1Base64, glb2Base64);
                }).subscribeOn(Schedulers.boundedElastic()))
                .flatMap(aiReq -> fastapiWebClient.post()
                        .uri("/ai/fusion") // FastAPI도 /ai/fusion 으로 맞춰야 함
                        .contentType(MediaType.APPLICATION_JSON)
                        .bodyValue(aiReq)
                        .retrieve()
                        .bodyToMono(AiFusionResponse.class))
                .flatMap(aiRes -> Mono.fromCallable(() ->
                                saveFusedModel(animalId1, animalId2, aiRes))
                        .subscribeOn(Schedulers.boundedElastic()));
    }

    private AnimalModel findAnimalOr404(Long id) {
        Optional<AnimalModel> opt = animalModelRepository.findById(id);
        return opt.orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Animal model not found: " + id));
    }

    private String encodeGlbFileToBase64(String filePath) throws IOException {
        Path path = Paths.get(filePath);
        if (!Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "GLB 파일이 존재하지 않습니다: " + filePath);
        }
        byte[] fileContent = Files.readAllBytes(path);
        return Base64.getEncoder().encodeToString(fileContent);
    }

    // AI 응답을 저장하고 FusionResponse 생성
    private FusionResponse saveFusedModel(Long animalId1,
                                          Long animalId2,
                                          AiFusionResponse aiResponse) {
        String fusedGlbBase64 = aiResponse.getFusedGlbBase64();
        if (fusedGlbBase64 == null || fusedGlbBase64.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI 응답에 GLB 데이터가 없습니다");
        }

        try {
            byte[] glbBytes = Base64.getDecoder().decode(fusedGlbBase64);

            Path uploadPath = Paths.get("./uploads");
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String baseName = "fusion_" + UUID.randomUUID();
            Path glbPath = uploadPath.resolve(baseName + ".glb");
            Files.write(glbPath, glbBytes);

            AnimalModel fused = new AnimalModel();
            fused.setName("Fused Model " + animalId1 + "-" + animalId2);
            fused.setGlbFilePath(glbPath.toString());

            AnimalModel saved = animalModelRepository.save(fused);

            return new FusionResponse(fusedGlbBase64, saved.getId());

        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "AI 응답 GLB Base64 디코딩 실패", e);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "GLB 파일 저장 실패", e);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "조합 모델 저장 중 오류", e);
        }
    }
}
