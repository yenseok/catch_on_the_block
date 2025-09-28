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
};
