// src/api/authApi.ts
import { apiClient } from "./apiClient";

export interface User {
  id: number;
  username: string;
  email: string;
  walletAddress: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  result: T;
}

const PATH = {
  login:  "/api/users/login",
  logout: "/api/users/logout",
  signup: "/api/users/signin",   // 서버가 signin 으로 구현됨
  me:     "/api/users/me",
};

// 공통 에러 메시지 추출기
const extractApiError = (err: any): string =>
  err?.response?.data?.message ??
  err?.response?.data?.result?.message ??
  err?.response?.data?.error ??
  err?.message ??
  "요청에 실패했습니다.";

export const authApi = {
  /** 로그인: username + password */
  login: async (username: string, password: string): Promise<ApiResponse<User>> => {
    try {
      const { data } = await apiClient.post(PATH.login, {
        username,
        password,
      });

      return data as ApiResponse<User>;
    } catch (error: any) {
      console.error("❌ Login API Request Error:", error);
      throw new Error(extractApiError(error));
    }
  },

  /** 회원가입 */
  signup: async (
    username: string,
    email: string,
    password: string
  ): Promise<ApiResponse<User>> => {
    try {
      const { data } = await apiClient.post(PATH.signup, {
        username, email, password,
      });
      return data as ApiResponse<User>;
    } catch (error: any) {
      console.error("❌ Signup API Request Error:", error);
      throw new Error(extractApiError(error));
    }
  },

  /** 로그아웃 */
  logout: async (): Promise<ApiResponse<null>> => {
    try {
      const { data } = await apiClient.post(PATH.logout);
      return data as ApiResponse<null>;
    } catch (error: any) {
      console.error("❌ Logout API Request Error:", error);
      throw new Error(extractApiError(error));
    }
  },

  /** 현재 사용자 (세션) */
  getCurrentUser: async (): Promise<User | null> => {
    try {
      const { data } = await apiClient.get(PATH.me);
      return (data?.result as User) ?? null;
    } catch (error) {
      console.error("❌ Get Current User API Request Error:", error);
      return null;
    }
  },

  /** 인증 상태 체크 (세션) */
  checkAuth: async (): Promise<boolean> => {
    try {
      const user = await authApi.getCurrentUser();
      return !!user;
    } catch {
      return false;
    }
  },

  /** (옵션) MetaMask 로그인 - 백엔드 미구현 상태 */
  metaMaskLogin: async (_walletAddress: string) => {
    console.warn("MetaMask login endpoint not implemented on server.");
    throw new Error("MetaMask login is not supported by the backend yet.");
  },
};
