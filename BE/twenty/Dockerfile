FROM openjdk:17-jdk-slim AS builder

WORKDIR /app

COPY build/libs/*.jar app.jar

FROM openjdk:17-slim

WORKDIR /app

ENV TZ=Asia/Seoul

COPY --from=builder /app/app.jar .

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]