// src/stores/fusionStore.ts
import { create } from 'zustand';

export type SlotId = 'left' | 'right';

export interface JointMarker {
  id: string;
  name: string;
  pos: [number, number, number];
}

export interface Specimen {
  id: string;
  slotId: SlotId;
  fileName?: string;
  glbUrl?: string;
  imageUrl?: string;        // ✅ 이미지 미리보기용 URL 추가
  status: 'empty' | 'ready';
  joints?: Record<string, JointMarker>;
}

// ✅ 조합 결과(모달 표시/저장용)
export type FusionResult = {
  resultGlbUrl?: string;      // 조합된 GLB (Blob/Object URL or 서버 URL)
  previewImageUrl?: string;   // 썸네일/스냅샷
  meta?: Record<string, any>; // 부가 정보(시간, seed 등)
};

interface FusionStore {
  specimens: Record<SlotId, Specimen>;
  uploadMock: (slotId: SlotId, file: File) => void;
  setGLB: (slotId: SlotId, glbUrl: string) => void;
  clearSpecimen: (slotId: SlotId) => void;
  addMarker: (slotId: SlotId, marker: JointMarker) => void;
  updateMarker: (slotId: SlotId, marker: JointMarker) => void;
  removeMarker: (slotId: SlotId, markerId: string) => void;

  // === Fusion API 상태 ===
  jobId?: string;
  setJobId: (jobId: string) => void;
  clearJobId: () => void;
  ensureJobId: () => Promise<string>;

  // === 조합 결과 모달 상태/액션 ===
  resultModalOpen: boolean;
  resultPayload?: FusionResult;
  openResultModal: (payload: FusionResult) => void;
  closeResultModal: () => void;
  saveResult: () => void; // 하단 “저장하기” 버튼 핸들러

  fusionStatus?: string;
  setFusionStatus: (status: string) => void;
  setResult: (result: FusionResult) => void;
  clearResult: () => void;
}

export const useFusionStore = create<FusionStore>((set, get) => ({
  specimens: {
    left: {
      id: 'left-specimen',
      slotId: 'left',
      status: 'empty',
      joints: {}
    },
    right: {
      id: 'right-specimen',
      slotId: 'right',
      status: 'empty',
      joints: {}
    }
  },

  // ✅ 이미지/GLB 모두 처리
  uploadMock: (slotId: SlotId, file: File) => {
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();

    const isGLB =
      name.endsWith('.glb') ||
      type === 'model/gltf-binary' ||
      type === 'model/gltf+binary';

    const isImage = type.startsWith('image/') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.png');

    const objectUrl = URL.createObjectURL(file);

    set((state) => ({
      specimens: {
        ...state.specimens,
        [slotId]: {
          ...state.specimens[slotId],
          fileName: file.name,
          glbUrl: isGLB ? objectUrl : undefined,
          imageUrl: isImage ? objectUrl : undefined,
          status: 'ready',
          joints: {}
        }
      }
    }));
  },

  setGLB: (slotId: SlotId, glbUrl: string) => {
    set((state) => ({
      specimens: {
        ...state.specimens,
        [slotId]: {
          ...state.specimens[slotId],
          glbUrl,
          imageUrl: undefined, // GLB를 명시적으로 세팅하면 이미지 URL은 해제
          status: 'ready'
        }
      }
    }));
  },

  clearSpecimen: (slotId: SlotId) => {
    set((state) => {
      // ✅ 메모리 누수 방지: 생성했던 Object URL 해제
      const { glbUrl, imageUrl } = state.specimens[slotId];
      if (glbUrl) URL.revokeObjectURL(glbUrl);
      if (imageUrl) URL.revokeObjectURL(imageUrl);

      return {
        specimens: {
          ...state.specimens,
          [slotId]: {
            id: `${slotId}-specimen`,
            slotId,
            status: 'empty',
            glbUrl: undefined,
            imageUrl: undefined,
            fileName: undefined,
            joints: {}
          }
        }
      };
    });
  },

  addMarker: (slotId: SlotId, marker: JointMarker) => {
    set((state) => ({
      specimens: {
        ...state.specimens,
        [slotId]: {
          ...state.specimens[slotId],
          joints: {
            ...state.specimens[slotId].joints,
            [marker.id]: marker
          }
        }
      }
    }));
  },

  updateMarker: (slotId: SlotId, marker: JointMarker) => {
    set((state) => ({
      specimens: {
        ...state.specimens,
        [slotId]: {
          ...state.specimens[slotId],
          joints: {
            ...state.specimens[slotId].joints,
            [marker.id]: marker
          }
        }
      }
    }));
  },

  removeMarker: (slotId: SlotId, markerId: string) => {
    set((state) => {
      const newJoints = { ...(state.specimens[slotId].joints || {}) };
      delete newJoints[markerId];
      return {
        specimens: {
          ...state.specimens,
          [slotId]: {
            ...state.specimens[slotId],
            joints: newJoints
          }
        }
      };
    });
  },

  // === Fusion API 상태/액션 구현 ===
  jobId: undefined,
  setJobId: (jobId: string) => set({ jobId }),
  clearJobId: () => set({ jobId: undefined }),
  ensureJobId: async () => {
    const cur = get().jobId;
    if (cur) return cur;
    try {
      // 최초 1회만 백엔드에 start 요청하여 jobId 발급
      const { jobId } = await (await import('../api/fusionApi')).fusionApi.start();
      set({ jobId });
      return jobId;
    } catch (e) {
      console.error('❌ ensureJobId failed:', e);
      throw e;
    }
  },

  // === 결과 모달 상태/액션 구현 ===
  resultModalOpen: false,
  resultPayload: undefined,

  openResultModal: (payload) => set({ resultModalOpen: true, resultPayload: payload }),

  closeResultModal: () => set({ resultModalOpen: false, resultPayload: undefined }),

  // 기본 저장 동작: GLB 있으면 GLB 다운로드, 없으면 프리뷰 이미지 다운로드
  saveResult: () => {
    const p = get().resultPayload;
    if (!p) return;

    const pick = p.resultGlbUrl || p.previewImageUrl;
    if (!pick) return;

    const a = document.createElement('a');
    a.href = pick;
    a.download = p.resultGlbUrl ? 'fusion_result.glb' : 'fusion_preview.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  },

  fusionStatus: undefined,
  setFusionStatus: (fusionStatus: string) => set({ fusionStatus }),
  setResult: (result: FusionResult) => set({ resultPayload: result }),
  clearResult: () => set({ resultPayload: undefined }),
}));
