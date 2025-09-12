package com.cob.twenty.domain.model.controller;

import com.cob.twenty.domain.model.dto.CombineModelsRequest;
import com.cob.twenty.domain.model.dto.CombinedModelResponse;
import com.cob.twenty.domain.model.service.ModelService;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/api/models")
public class ModelController {

    private final ModelService modelService;

    public ModelController(ModelService modelService) {
        this.modelService = modelService;
    }

    @GetMapping("/{fileName}")
    public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbModel(@PathVariable String fileName) {
        return modelService.getGlbFile(fileName)
                .map(responseEntity -> {
                    HttpHeaders headers = new HttpHeaders();
                    headers.setContentType(MediaType.parseMediaType("model/gltf-binary"));
                    headers.setContentDispositionFormData("attachment", fileName);
                    return new ResponseEntity<>(responseEntity.getBody(), headers, responseEntity.getStatusCode());
                });
    }

    @PostMapping("/combine") // New endpoint for combining models
    public Mono<ResponseEntity<CombinedModelResponse>> combineModels(@RequestBody CombineModelsRequest request) {
        return modelService.combineAnimalModels(request.getAnimalId1(), request.getAnimalId2())
                .map(combinedModelResponse -> ResponseEntity.ok(combinedModelResponse));
    }
}
