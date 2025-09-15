package com.cob.twenty.domain.inventory.controller;

import com.cob.twenty.domain.inventory.dto.CombineModelsRequest;
import com.cob.twenty.domain.inventory.dto.CombinedModelResponse;
import com.cob.twenty.domain.inventory.service.InventoryService;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/{fileName}")
    public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbModel(@PathVariable String fileName) {
        return inventoryService.getGlbFile(fileName)
                .map(responseEntity -> {
                    HttpHeaders headers = new HttpHeaders();
                    headers.setContentType(MediaType.parseMediaType("model/gltf-binary"));
                    headers.setContentDispositionFormData("attachment", fileName);
                    return new ResponseEntity<>(responseEntity.getBody(), headers, responseEntity.getStatusCode());
                });
    }

    @PostMapping("/combine")
    public Mono<ResponseEntity<CombinedModelResponse>> combineModels(@RequestBody CombineModelsRequest request) {
        return inventoryService.combineAnimalModels(request.getAnimalId1(), request.getAnimalId2())
                .map(ResponseEntity::ok);
    }
}
