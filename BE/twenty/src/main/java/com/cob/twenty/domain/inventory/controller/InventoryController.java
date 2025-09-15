package com.cob.twenty.domain.inventory.controller;

import com.cob.twenty.domain.inventory.dto.FusionRequest;
import com.cob.twenty.domain.inventory.dto.FusionResponse;
import com.cob.twenty.domain.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.multipart.FilePart;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    /** GLB 다운로드 */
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

    /** ID 기반 조합 */
    @PostMapping("/fusion")
    public Mono<ResponseEntity<FusionResponse>> fuseByIds(@RequestBody FusionRequest request) {
        return inventoryService.fuseAnimalModels(request.getAnimalId1(), request.getAnimalId2())
                .map(ResponseEntity::ok);
    }

    /** GLB 업로드 기반 간소화 조합 */
    @PostMapping(value = "/fusion/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Mono<ResponseEntity<FusionResponse>> fuseFromUpload(
            @RequestPart("glb1") FilePart glb1,
            @RequestPart("glb2") FilePart glb2
    ) {
        return Mono.zip(filePartToBytes(glb1), filePartToBytes(glb2))
                .flatMap(tuple -> inventoryService.fuseFromRawGlbs(tuple.getT1(), tuple.getT2()))
                .map(ResponseEntity::ok);
    }

    private Mono<byte[]> filePartToBytes(FilePart filePart) {
        return DataBufferUtils.join(filePart.content())
                .publishOn(Schedulers.boundedElastic())
                .map(buf -> {
                    byte[] bytes = new byte[buf.readableByteCount()];
                    buf.read(bytes);
                    DataBufferUtils.release(buf);
                    return bytes;
                });
    }
}