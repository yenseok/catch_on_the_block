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
  status: 'empty' | 'ready';
  joints?: Record<string, JointMarker>;
}

interface FusionStore {
  specimens: Record<SlotId, Specimen>;
  uploadMock: (slotId: SlotId, file: File) => void;
  setGLB: (slotId: SlotId, glbUrl: string) => void;
  clearSpecimen: (slotId: SlotId) => void;
  addMarker: (slotId: SlotId, marker: JointMarker) => void;
  updateMarker: (slotId: SlotId, marker: JointMarker) => void;
  removeMarker: (slotId: SlotId, markerId: string) => void;
}

export const useFusionStore = create<FusionStore>((set) => ({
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

  uploadMock: (slotId: SlotId, file: File) => {
    const glbUrl = URL.createObjectURL(file);
    set((state) => ({
      specimens: {
        ...state.specimens,
        [slotId]: {
          ...state.specimens[slotId],
          fileName: file.name,
          glbUrl,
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
          status: 'ready'
        }
      }
    }));
  },

  clearSpecimen: (slotId: SlotId) => {
    set((state) => {
      // Revoke the object URL to prevent memory leaks
      if (state.specimens[slotId].glbUrl) {
        URL.revokeObjectURL(state.specimens[slotId].glbUrl!);
      }

      return {
        specimens: {
          ...state.specimens,
          [slotId]: {
            id: `${slotId}-specimen`,
            slotId,
            status: 'empty',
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
      const newJoints = { ...state.specimens[slotId].joints };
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
  }
}));