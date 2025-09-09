FROM openjdk:17-jdk-slim AS builder

WORKDIR /app

# Gradle 파일들 먼저 복사 (캐시 최적화)
COPY build.gradle settings.gradle gradlew ./
COPY gradle gradle

# 소스 코드 복사
COPY src src

# 빌드 실행
RUN chmod +x gradlew && ./gradlew bootJar

FROM openjdk:17-slim

WORKDIR /app

ENV TZ=Asia/Seoul

# JAR 파일 복사
COPY --from=builder /app/build/libs/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]