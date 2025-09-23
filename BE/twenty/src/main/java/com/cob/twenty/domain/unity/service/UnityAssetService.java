package com.cob.twenty.domain.unity.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
public class UnityAssetService {

    @Value("${unity.editor.path:C:/Program Files/Unity/Hub/Editor/2022.3.20f1/Editor/Unity.exe}")
    private String unityEditorPath;

    @Value("${unity.project.path:./unity-project}")
    private String unityProjectPath;

    @Value("${storage.root:./uploads}")
    private String storageRoot;

    public enum AssetType {
        UNITYPACKAGE("unitypackage"),
        UPM("upm"),
        BUNDLE("bundle");

        private final String value;

        AssetType(String value) {
            this.value = value;
        }

        public String getValue() {
            return value;
        }
    }

    /**
     * FBX 파일을 Unity Asset으로 변환
     * @param fbxFilePath FBX 파일 경로
     * @param assetType 출력 Unity Asset 타입
     * @param userId 사용자 ID
     * @return 변환된 Unity Asset 파일 경로
     */
    public String convertFbxToUnityAsset(String fbxFilePath, AssetType assetType, Long userId) throws IOException, InterruptedException {
        String jobId = UUID.randomUUID().toString();

        // 작업 디렉토리 생성
        Path tempDir = Paths.get(storageRoot, "temp", "job-" + jobId);
        Path inputDir = tempDir.resolve("input");
        Path outputDir = tempDir.resolve("output");
        Files.createDirectories(inputDir);
        Files.createDirectories(outputDir);

        // FBX 파일을 작업 디렉토리로 복사
        Path sourceFile = Paths.get(fbxFilePath);
        Path targetFile = inputDir.resolve(sourceFile.getFileName());
        Files.copy(sourceFile, targetFile);

        log.info("Unity 변환 시작: jobId={}, assetType={}, input={}", jobId, assetType, targetFile);

        // Unity 배치 명령어 실행
        String unityAssetPath = executeUnityBatch(targetFile.toString(), assetType, outputDir.toString(), jobId);

        log.info("Unity 변환 완료: jobId={}, output={}", jobId, unityAssetPath);
        return unityAssetPath;
    }

    /**
     * Unity Editor 배치 모드 실행
     */
    private String executeUnityBatch(String inputPath, AssetType assetType, String outputPath, String jobId)
            throws IOException, InterruptedException {

        ProcessBuilder processBuilder = new ProcessBuilder(
            unityEditorPath,
            "-batchmode",
            "-nographics",
            "-quit",
            "-projectPath", unityProjectPath,
            "-executeMethod", "Pipeline.Run",
            "--input", inputPath,
            "--type", assetType.getValue(),
            "--output", outputPath,
            "--jobId", jobId
        );

        processBuilder.redirectErrorStream(true);
        Process process = processBuilder.start();

        // 실시간 로그 모니터링
        monitorUnityProcess(process, jobId);

        // 프로세스 완료 대기 (최대 10분)
        boolean finished = process.waitFor(10, TimeUnit.MINUTES);

        if (!finished) {
            process.destroyForcibly();
            throw new ResponseStatusException(HttpStatus.REQUEST_TIMEOUT,
                "Unity 변환 작업이 시간 초과되었습니다: " + jobId);
        }

        int exitCode = process.exitValue();
        if (exitCode != 0) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "Unity 변환 작업이 실패했습니다: exitCode=" + exitCode);
        }

        // 생성된 Asset 파일 경로 반환
        return findGeneratedAsset(outputPath, assetType);
    }

    /**
     * Unity 프로세스 실시간 모니터링
     */
    private void monitorUnityProcess(Process process, String jobId) {
        new Thread(() -> {
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream()))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    // Unity 진행률 로그 파싱
                    if (line.contains("PROGRESS:")) {
                        parseProgressLog(line, jobId);
                    } else if (line.contains("ERROR:")) {
                        log.error("Unity 에러 [{}]: {}", jobId, line);
                    } else {
                        log.info("Unity 로그 [{}]: {}", jobId, line);
                    }
                }
            } catch (IOException e) {
                log.error("Unity 프로세스 모니터링 중 오류: {}", e.getMessage());
            }
        }).start();
    }

    /**
     * Unity 진행률 로그 파싱
     */
    private void parseProgressLog(String logLine, String jobId) {
        try {
            // 예: "PROGRESS: 50% - Importing FBX model"
            if (logLine.contains("PROGRESS:")) {
                String[] parts = logLine.split("PROGRESS:")[1].trim().split(" - ");
                String percentage = parts[0].trim();
                String message = parts.length > 1 ? parts[1].trim() : "";

                log.info("Unity 진행률 [{}]: {} - {}", jobId, percentage, message);

                // TODO: 실시간 진행률을 클라이언트에 전송 (WebSocket/SSE)
                // progressService.updateProgress(jobId, percentage, message);
            }
        } catch (Exception e) {
            log.warn("진행률 파싱 실패: {}", logLine, e);
        }
    }

    /**
     * 생성된 Unity Asset 파일 찾기
     */
    private String findGeneratedAsset(String outputPath, AssetType assetType) throws IOException {
        Path outputDir = Paths.get(outputPath);

        switch (assetType) {
            case UNITYPACKAGE:
                return Files.walk(outputDir)
                    .filter(p -> p.toString().endsWith(".unitypackage"))
                    .findFirst()
                    .map(Path::toString)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "UnityPackage 파일이 생성되지 않았습니다."));

            case UPM:
                return Files.walk(outputDir)
                    .filter(p -> Files.isDirectory(p) && p.getFileName().toString().startsWith("com."))
                    .findFirst()
                    .map(Path::toString)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "UPM 패키지가 생성되지 않았습니다."));

            case BUNDLE:
                return Files.walk(outputDir)
                    .filter(p -> p.toString().endsWith(".bundle") || p.toString().endsWith(".assetbundle"))
                    .findFirst()
                    .map(Path::toString)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "AssetBundle이 생성되지 않았습니다."));

            default:
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "지원하지 않는 Asset 타입입니다: " + assetType);
        }
    }

    /**
     * Unity Asset을 압축하여 다운로드 준비
     */
    public byte[] prepareAssetForDownload(String assetPath, AssetType assetType) throws IOException {
        Path path = Paths.get(assetPath);

        if (assetType == AssetType.UPM && Files.isDirectory(path)) {
            // UPM 패키지는 디렉토리이므로 ZIP으로 압축
            return compressDirectoryToZip(path);
        } else {
            // 단일 파일은 그대로 반환
            return Files.readAllBytes(path);
        }
    }

    /**
     * 디렉토리를 ZIP으로 압축
     */
    private byte[] compressDirectoryToZip(Path directory) throws IOException {
        // TODO: ZIP 압축 구현
        // 현재는 Mock으로 빈 배열 반환
        log.info("디렉토리 ZIP 압축: {}", directory);
        return new byte[0];
    }
}