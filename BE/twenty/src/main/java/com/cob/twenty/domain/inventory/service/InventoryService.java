package com.cob.twenty.domain.inventory.service;

import com.cob.twenty.common.animal.entity.AnimalModel;
import com.cob.twenty.common.animal.repository.AnimalModelRepository;
import com.cob.twenty.domain.inventory.dto.AiCombineRequest;
import com.cob.twenty.domain.inventory.dto.AiCombineResponse;
import com.cob.twenty.domain.inventory.dto.CombinedModelResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Base64;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class InventoryService {

    private final WebClient fastapiWebClient;
    private final AnimalModelRepository animalModelRepository;

    public InventoryService(@Qualifier("fastapiWebClient") WebClient fastapiWebClient,
                            AnimalModelRepository animalModelRepository) {
        this.fastapiWebClient = fastapiWebClient;
        this.animalModelRepository = animalModelRepository;
    }

    public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbFile(String fileName) {
        return fastapiWebClient.get()
                .uri("/models/{fileName}", fileName)
                .accept(MediaType.parseMediaType("model/gltf-binary"))
                .retrieve()
                .toEntityFlux(DataBuffer.class);
    }

    public Mono<CombinedModelResponse> combineAnimalModels(Long animalId1, Long animalId2) {
        return Mono.zip(
                Mono.justOrEmpty(animalModelRepository.findById(animalId1))
                        .switchIfEmpty(Mono.error(new RuntimeException("Animal model 1 not found"))),
                Mono.justOrEmpty(animalModelRepository.findById(animalId2))
                        .switchIfEmpty(Mono.error(new RuntimeException("Animal model 2 not found")))
        )
        .flatMap(tuple -> {
            AnimalModel model1 = tuple.getT1();
            AnimalModel model2 = tuple.getT2();

            try {
                String glb1Base64 = encodeGlbFileToBase64(model1.getGlbFilePath());
                String glb2Base64 = encodeGlbFileToBase64(model2.getGlbFilePath());

                AiCombineRequest aiRequest = new AiCombineRequest(glb1Base64, glb2Base64);

                return fastapiWebClient.post()
                        .uri("/ai/combine") // New FastAPI endpoint for AI combination
                        .contentType(MediaType.APPLICATION_JSON)
                        .bodyValue(aiRequest)
                        .retrieve()
                        .bodyToMono(AiCombineResponse.class)
                        .flatMap(aiResponse -> {
                            try {
                                String combinedGlbBase64 = aiResponse.getCombinedGlbBase64();
                                byte[] combinedGlbBytes = Base64.getDecoder().decode(combinedGlbBase64);

                                String uploadDir = "./uploads/";
                                Path uploadPath = Paths.get(uploadDir);
                                if (!Files.exists(uploadPath)) {
                                    Files.createDirectories(uploadPath);
                                }
                                String combinedFileName = "combined_" + UUID.randomUUID().toString() + ".glb";
                                Path combinedFilePath = uploadPath.resolve(combinedFileName);
                                Files.write(combinedFilePath, combinedGlbBytes);

                                AnimalModel combinedModel = new AnimalModel();
                                combinedModel.setName("Combined Model " + animalId1 + "-" + animalId2);
                                combinedModel.setGlbFilePath(combinedFilePath.toString());

                                return Mono.just(animalModelRepository.save(combinedModel))
                                        .map(savedModel -> new CombinedModelResponse(combinedGlbBase64, savedModel.getId()));

                            } catch (IOException e) {
                                return Mono.error(new RuntimeException("Failed to save combined GLB file", e));
                            } catch (Exception e) { // Catch all other exceptions during save/map
                                return Mono.error(new RuntimeException("Error during saving combined model or mapping response", e));
                            }
                        });
            } catch (IOException e) {
                return Mono.error(new RuntimeException("Failed to read GLB file from disk", e));
            }
        });
    }

    private String encodeGlbFileToBase64(String filePath) throws IOException {
        Path path = Paths.get(filePath);
        byte[] fileContent = Files.readAllBytes(path);
        return Base64.getEncoder().encodeToString(fileContent);
    }
}
