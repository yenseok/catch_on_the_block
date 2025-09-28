import { apiClient } from "./apiClient";

// 마켓 인벤토리 API
export const marketInventoryApi = {
  // 구매한 아이템 인벤토리 조회
  getMarketInventory: async () => {
    try {
      const response = await apiClient.get("/api/market/inventory");

      return response.data;
    } catch (error) {
      console.error("❌ 마켓 인벤토리 조회 요청 Error:", error);
      throw error;
    }
  },

  // 구매한 아이템 다운로드
  downloadItem: async (itemId: number) => {
    try {
      const response = await apiClient.get(`/api/market/inventory/download/${itemId}`, {
        responseType: 'blob',
      });

      // 파일 다운로드 처리
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `model_${itemId}.glb`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      console.error("❌ 아이템 다운로드 Error:", error);
      throw error;
    }
  },
};