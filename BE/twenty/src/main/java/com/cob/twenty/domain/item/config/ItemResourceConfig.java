package com.cob.twenty.domain.item.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ItemResourceConfig implements WebMvcConfigurer {

    @Value("${storage.root:./storage}")
    private String storageRoot;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/storage/models/**")
                .addResourceLocations("file:" + storageRoot + "/models/");
    }
}