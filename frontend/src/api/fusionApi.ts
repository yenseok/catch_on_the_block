import { apiClient } from "./apiClient";

// ✅ New paired-flow APIs
// 1) start(): POST /inventory/fusion/start -> { jobId }
// 2) submitSide(jobId, side, body): POST /inventory/fusion/submit/:jobId?side=left|right
//    - body can be FormData (for images) or JSON (for metadata)
export const fusionApi = {
  start: async (): Promise<{ jobId: string }> => {
    const res = await apiClient.post('/inventory/fusion/start');
    return res.data;
  },
  submitSide: async (
    jobId: string,
    side: 'left' | 'right',
    body: FormData | Record<string, any>
  ) => {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await apiClient.post(
      `/inventory/fusion/submit/${jobId}?side=${side}`,
      body,
      {
        headers: isForm ? { 'Content-Type': 'multipart/form-data' } : undefined,
      }
    );
    return res.data;
  },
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

      const res = await apiClient.post("/v1/inventory/fusion", reqData);

      return res.data;
    } catch (error) {
      console.error("❌ 동물 조합 API Request Error:", error);
    }
  } ,
  // ⚠️ DEPRECATED: use start() + submitSide()
  // 이미지 업로드
  uploadFusionImages: async (formData: FormData) => {
    try {
      const res = await apiClient.post(
        "/inventory/fusion/upload",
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
      const res = await apiClient.get(`/inventory/fusion/status/${jobId}`);
      return res.data;
    } catch (error) {
      console.error("❌ Fusion 상태 조회 API Request Error:", error);
    }
  },
  // 키포인트 전송
  sendKeypoints: async (jobId: string, payload: any) => {
    try {
      const res = await apiClient.post(
        `/inventory/fusion/keypoints/${jobId}`,
        payload
      );
      return res.data;
    } catch (error) {
      console.error("❌ Fusion 키포인트 전송 API Request Error:", error);
    }
  },
};
