// package com.cob.twenty.global.config;
//
// import org.springframework.beans.factory.annotation.Value;
// import org.springframework.context.annotation.Bean;
// import org.springframework.context.annotation.Configuration;
// import org.springframework.web.reactive.function.client.WebClient;
//
// @Configuration
// public class WebClientConfig {
//
//     @Value("${app.fastapi.base-url}")
//     private String fastapiBaseUrl;
//
//     @Bean("fastapiWebClient")
//     public WebClient webClient() {
//         return WebClient.builder().baseUrl(fastapiBaseUrl).build();
//     }
// }
