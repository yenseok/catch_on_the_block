import axios from "axios";
import type { AxiosInstance } from "axios";

// API 클라이언트 생성
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || "", // 프록시 사용 시 빈 문자열
    timeout: 300000, // 300초 타임아웃
    withCredentials: true,
    headers: {
      "Content-Type": "application/json",
    },
  });

  return client;
};

// API 클라이언트 인스턴스 생성 및 내보내기
export const apiClient = createApiClient();
