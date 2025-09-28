# ~/deploy/ganache/Dockerfile (수정 후)

# Node.js 18 버전 이미지를 기반으로 시작
FROM node:18-alpine

# Ganache 설치 (이전과 동일)
RUN npm install -g ganache

# Ganache가 데이터를 저장할 디렉토리 생성 및 권한 설정
RUN mkdir -p /ganache_data && chown -R node:node /ganache_data
USER node
WORKDIR /ganache_data
VOLUME /ganache_data

# 컨테이너의 8545 포트를 엶
EXPOSE 8545

# ? 이 컨테이너의 기본 실행 프로그램을 'ganache'로 지정
ENTRYPOINT ["ganache"]