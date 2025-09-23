# JRE만 포함된 가벼운 최종 이미지를 사용합니다.
FROM openjdk:17-slim

WORKDIR /app

ENV TZ=Asia/Seoul

COPY app.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]