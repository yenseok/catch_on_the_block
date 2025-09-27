package com.cob.twenty.domain.item.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@Slf4j
public class FileUploadServiceImpl implements FileUploadService {

    @Value("${storage.root:./storage}")
    private String storageRoot;

    @Value("${custom.service.url:http://localhost:8080}")
    private String baseUrl;

    @Override
    public String uploadGlbFile(MultipartFile file) {
        try {
          // 1. 고유한 파일명 생성
            String filename = generateUniqueFilename(file.getOriginalFilename());
            // 2. 업로드 디렉토리 준비 (storage/models)
            Path uploadDir = Paths.get(storageRoot, "models");

            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir); // 디렉토리가 없으면 생성
            }

            // 3. 실제 파일을 디스크에 저장
            Path filePath = uploadDir.resolve(filename);
            Files.copy(file.getInputStream(), filePath);

            log.info("GLB 파일 업로드 완료: {}", filePath);

            // 4. 접근 가능한 URL 반환
            return baseUrl + "/storage/models/" + filename;

        } catch (IOException e) {
            log.error("파일 업로드 실패: {}", e.getMessage());
            throw new RuntimeException("파일 업로드에 실패했습니다.", e);
        }
    }

    private String generateUniqueFilename(String originalFilename) {
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss"));
        String uuid = UUID.randomUUID().toString().substring(0, 8);
        String extension = getFileExtension(originalFilename);
        return timestamp + "_" + uuid + extension;
    }

    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(filename.lastIndexOf("."));
    }
}
