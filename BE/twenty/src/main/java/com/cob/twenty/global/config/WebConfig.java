package com.cob.twenty.global.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

	@Value("${upload.dir:/uploads}")
	private String uploadDirPath;

	@Override
	public void addResourceHandlers(ResourceHandlerRegistry registry) {
		String generalWebPath = "/api/uploads/**";
		String generalResourcePath = "file:///" + uploadDirPath + "/";

		registry.addResourceHandler(generalWebPath)
			.addResourceLocations(generalResourcePath);
	}

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		registry.addMapping("/api/**")
			.allowedOrigins("http://localhost:3000", "http://localhost:5173", "http://localhost:8081")
			.allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
			.allowedHeaders("*")
			.allowCredentials(true);
	}
}