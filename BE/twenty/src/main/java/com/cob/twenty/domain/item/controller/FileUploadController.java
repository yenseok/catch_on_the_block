package com.cob.twenty.domain.item.controller;

import com.cob.twenty.common.response.ApiResponse;
import com.cob.twenty.domain.item.service.FileUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/files")
public class FileUploadController {

    private final FileUploadService fileUploadService;

    @PostMapping("/upload/glb")
    public ResponseEntity<ApiResponse<String>> uploadGlbFile(
            @RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body(ApiResponse.error("파일이 선택되지 않았습니다."));
            }

            if (!isGlbFile(file)) {
                return ResponseEntity.badRequest()
                        .body(ApiResponse.error("GLB 파일만 업로드 가능합니다."));
            }

            String fileUrl = fileUploadService.uploadGlbFile(file);
            return ResponseEntity.ok(
                    ApiResponse.success("파일이 성공적으로 업로드되었습니다.", fileUrl));

        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(ApiResponse.error("파일 업로드 중 오류가 발생했습니다: " + e.getMessage()));
        }
    }

    private boolean isGlbFile(MultipartFile file) {
        String filename = file.getOriginalFilename();
        return filename != null && filename.toLowerCase().endsWith(".glb");
    }
}