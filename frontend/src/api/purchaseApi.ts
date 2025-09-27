import { apiClient } from "./apiClient";

// 아이템 조합 API
export const purchaseApi = {
  // 구매 요청
  purchaseItem: async (itemId: number) => {
    try {
      const response = await apiClient.post(`/api/market/purchases/${itemId}`);

      return response.data;
    } catch (error) {
      console.error("❌ 구매 요청 Error:", error);
    }
  },

  // 내 거래 목록 조회
  getPurchaseById: async () => {
    try {
      const response = await apiClient.get("/api/market/purchases/buyer");

      return response.data;
    } catch (error) {
      console.error("❌ 내 거래 목록 조회 요청 Error:", error);
    }
  },

};
