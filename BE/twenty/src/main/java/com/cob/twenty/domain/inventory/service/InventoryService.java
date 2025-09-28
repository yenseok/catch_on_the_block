// package com.cob.twenty.domain.inventory.service;
//
// import lombok.RequiredArgsConstructor;
// import lombok.extern.slf4j.Slf4j;
// import org.springframework.beans.factory.annotation.Qualifier;
// import org.springframework.core.io.buffer.DataBuffer;
// import org.springframework.http.MediaType;
// import org.springframework.http.ResponseEntity;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;
// import org.springframework.web.reactive.function.client.WebClient;
// import reactor.core.publisher.Flux;
// import reactor.core.publisher.Mono;
//
// @Slf4j
// @Service
// @RequiredArgsConstructor
// public class InventoryService {
//
//     private static final String CONTENT_TYPE_GLB = "model/gltf-binary";
//
//     @Qualifier("fastapiWebClient")
//     private final WebClient fastapiWebClient;
//
//     @Transactional(readOnly = true)
//     public Mono<ResponseEntity<Flux<DataBuffer>>> getGlbFile(String fileName) {
//         return fastapiWebClient.get()
//                 .uri("/models/{fileName}", fileName)
//                 .accept(MediaType.parseMediaType(CONTENT_TYPE_GLB))
//                 .retrieve()
//                 .toEntityFlux(DataBuffer.class);
//     }
//
//     @Transactional(readOnly = true)
//     public byte[] getGlbFileAsBytes(String fileName) throws Exception {
//         return fastapiWebClient.get()
//                 .uri("/models/{fileName}", fileName)
//                 .accept(MediaType.parseMediaType(CONTENT_TYPE_GLB))
//                 .retrieve()
//                 .bodyToMono(byte[].class)
//                 .block();
//     }
//
//
//
//
//
//
// }