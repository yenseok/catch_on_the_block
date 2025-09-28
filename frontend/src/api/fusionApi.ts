import { apiClient } from "./apiClient";

// 동물 조합 API
export const fusionApi = {
  // 동물 조합
  fuseAnimals: async (
    userAnimalId1: number,
    userAnimalId2: number,
    userId: number
  ) => {
    try {
      const reqData = {
        userAnimalId1,
        userAnimalId2,
        userId,
      };

      const res = await apiClient.post("/api/v1/inventory/fusion", reqData);

      return res.data;
    } catch (error) {
      console.error("❌ 동물 조합 API Request Error:", error);
    }
  } ,
  // 이미지 업로드
  uploadFusionImages: async (formData: FormData) => {
    try {
      const res = await apiClient.post(
        "/api/inventory/fusion/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      return res.data;
    } catch (error) {
      console.error("❌ Fusion 이미지 업로드 API Request Error:", error);
    }
  },
  // 조합 상태 조회
  getFusionStatus: async (jobId: string) => {
    try {
      const res = await apiClient.get(`/api/inventory/fusion/status/${jobId}`);
      return res.data;
    } catch (error) {
      console.error("❌ Fusion 상태 조회 API Request Error:", error);
    }
  },
  // 키포인트 전송
  sendKeypoints: async (jobId: string, payload: any) => {
    try {
      const res = await apiClient.post(
        `/api/inventory/fusion/keypoints/${jobId}`,
        payload
      );
      return res.data;
    } catch (error) {
      console.error("❌ Fusion 키포인트 전송 API Request Error:", error);
    }
  },
};
