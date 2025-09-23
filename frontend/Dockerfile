FROM node:20 AS builder
WORKDIR /app
COPY package*.json ./
RUN rm -rf package-lock.json node_modules && \
    npm cache clean --force && \
    npm install
COPY . .

# tsconfig.json 심볼릭 링크 생성
RUN ln -s tsconfig.app.json tsconfig.json

ARG VITE_APP_BASE_URL
ENV VITE_APP_BASE_URL=$VITE_APP_BASE_URL
RUN npm run build

FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]