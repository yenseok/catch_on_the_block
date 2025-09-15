package com.cob.twenty.global.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

	@Value("${upload.dir:/uploads}")
	private String uploadDirPath;

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		// 파일 업로드 경로 설정
		String generalWebPath = "/api/uploads/**";

		// 파일 시스템 경로 설정
		String generalResourcePath = "file:///" + uploadDirPath + "/";

		// 리소스 핸들러 등록
		registry.addResourceHandler(generalWebPath)
			.addResourceLocations(generalResourcePath);
	}
}