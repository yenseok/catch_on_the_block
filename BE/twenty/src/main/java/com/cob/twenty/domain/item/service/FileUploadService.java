package com.cob.twenty.domain.item.service;

import org.springframework.web.multipart.MultipartFile;

public interface FileUploadService {
    String uploadGlbFile(MultipartFile file);
}