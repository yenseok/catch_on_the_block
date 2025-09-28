package com.cob.twenty.domain.fusion.utils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class GeminiApiUtil {

    @Value("${GEMINI_API_KEY}")
    private String apiKey;

    private static final String GEMINI_API_URL =
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent";

    private static final ObjectMapper mapper = new ObjectMapper();

    public String reposeAnimal(String base64Image) {
        return generateImage(
            List.of(base64Image), 
            "Repose the animal into a neutral A-pose (head facing its own front, not looking at the camera).Show the animal from a slight side angle, positioned so that the animal is oriented facing toward the viewer’s left-hand side, while still partly showing the front of the body. The scene should be isolated on a transparent background, without shadows or background elements.."
            );
    }

    public String fuseTexture(String base64Image1, String base64Image2, String base64Target) {
        return generateImage(
            List.of(base64Image1, base64Image2, base64Target),
            "Extract the natural fur/skin patterns from the first two animals and blend them into a new seamless pattern. Apply this pattern naturally onto the third animal, while preserving the pose and perspective of the third image."
            );
    }

    public String fuseAnimal(String base64Image1, String base64Image2) {
        return generateImage(
            List.of(base64Image1, base64Image2),
            "Fuse the two animals together into a single cohesive creature. Blend their physical features, colors, and textures naturally to create a harmonious hybrid animal. The resulting creature should look realistic and anatomically plausible, combining elements from both source images. transparent background."
            );
    }

    public String generateImage(List<String> base64Images, String prompt) {
        try {
            List<Map<String, Object>> parts = new ArrayList<>();

            for (int i = 0; i < Math.min(base64Images.size(), 3); i++) {
                String base64 = base64Images.get(i);

                Map<String, Object> inlineData = new LinkedHashMap<>();
                inlineData.put("mime_type", "image/png");
                inlineData.put("data", base64);

                Map<String, Object> part = new HashMap<>();
                part.put("inline_data", inlineData);
                parts.add(part);
            }

            if (prompt == null || prompt.isBlank()) {
                prompt = "Generate an image using the uploaded images.";
            }
            parts.add(Map.of("text", prompt));

            Map<String, Object> body = Map.of("contents", List.of(Map.of("parts", parts)));
            String requestBody = mapper.writeValueAsString(body);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(GEMINI_API_URL + "?key=" + apiKey))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            HttpClient client = HttpClient.newHttpClient();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            String responseBody = response.body();
            int idx = responseBody.indexOf("\"data\":");
            if (idx == -1) return "❌ Gemini 응답에 이미지 없음";

            int start = responseBody.indexOf("\"", idx + 7) + 1;
            int end = responseBody.indexOf("\"", start);
            return responseBody.substring(start, end);

        } catch (Exception e) {
            log.error("Gemini API 호출 중 오류 발생", e);
            return "❌ Gemini 호출 실패: " + e.getMessage();
        }
    }
}
