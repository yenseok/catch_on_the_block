import { apiClient } from "./apiClient";

interface registerItemRequest {
  name: string;
  explanation: string;
  sellerId: number;
  price: number;
  modelFileUrl: string;
}

// 아이템 조합 API
export const itemApi = {
  // 상품 등록
  registerItem: async (requestData: registerItemRequest) => {
    try {
      const response = await apiClient.post("/api/market/item", requestData);

      return response.data;
    } catch (error) {
      console.error("❌ 상품 등록 요청청 Error:", error);
    }
  },

  // 상품 목록 조회
  getAllItem: async (sortBy: "latest" | "sales" = "latest") => {
    try {
      const response = await apiClient.get(`/api/market/item?sortBy=${sortBy}`);

      return response.data;
    } catch (error) {
      console.error("❌ 상품 목록 조회 요청 Error:", error);
    }
  },

  // 상품 상세 조회
  getItemById: async (id: number) => {
    try {
      const response = await apiClient.get(`/api/market/item/${id}`);

      return response.data;
    } catch (error) {
      console.error("❌ 상품 상세 조회 요청 Error:", error);
    }
  },

  // 상품 삭제
  deleteItem: async (id: number, sellerId: number) => {
    try {
      const response = await apiClient.delete(
        `/api/market/item/${id}?sellerId=${sellerId}`
      );

      return response.data;
    } catch (error) {
      console.error("❌ 상품 삭제 요청 Error:", error);
    }
  },
};
