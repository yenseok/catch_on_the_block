# frontend/Dockerfile
FROM node:18-alpine as build

WORKDIR /app

# 환경변수 받기
ARG VITE_API_BASE_URL
ARG VITE_FILE_BASE_URL

# 환경변수 설정
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_FILE_BASE_URL=$VITE_FILE_BASE_URL

# 의존성 설치
COPY package*.json ./
RUN npm ci

# 소스 복사 및 빌드
COPY . .
RUN npm run build

# Nginx로 서빙
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]