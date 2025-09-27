// 조합 애니메이션 타이밍 상수
export const FUSION_TIMING = {
  PARTICLE_TRANSFORMATION: 2000,
  PARTICLE_CONVERGENCE: 4000,
  MACHINE_WORKING: 5000,
  ANIMAL_REVEAL_DELAY: 1000,

  GLB_LOADING_DELAY: 500,
  ANIMAL_CONTAINER_DELAY: 500,
  LAYOUT_READY_DELAY: 1000,
  CANVAS_MOUNT_DELAY: 300,
} as const;

// 파티클 설정
export const PARTICLE_CONFIG = {
  PARTICLES_PER_ANIMAL: 80,
  TOTAL_ANIMALS: 2,
  CONTAINER_OFFSET: 200,
  CONTAINER_Y_POSITION: 180,
  PARTICLE_SIZE_RANGE: { MIN: 6, MAX: 18 },
  DELAY_RANGE: 800,
  SPREAD_RANGE: 50,
} as const;

// 파티클 색상 팔레트
export const PARTICLE_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
  "#A8E6CF", "#FF8B94", "#FFD93D", "#6BCF7F", "#4D96FF",
  "#9B59B6", "#E67E22", "#F39C12", "#1ABC9C", "#E74C3C",
] as const;

// 3D 모델 설정
export const GLB_CONFIG = {
  CAMERA_POSITION: [0, 0, 4] as const,
  CAMERA_FOV: 50,
  ROTATION_SPEED: 0.8,
  AMBIENT_LIGHT_INTENSITY: 0.5,
  DIRECTIONAL_LIGHT_INTENSITY: 1,
  DIRECTIONAL_LIGHT_POSITION: [10, 10, 5] as const,
} as const;

// 스타일 클래스 상수
export const FUSION_STYLES = {
  CONTAINER: "relative w-full h-screen overflow-hidden bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50",
  ANIMAL_GRID: "flex justify-center items-center gap-16 pt-16",
  BUTTON_BASE: "absolute bottom-10 left-1/2 transform -translate-x-1/2 px-12 py-4 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white rounded-2xl font-bold text-xl shadow-2xl border border-white/20",
  ANIMAL_CONTAINER: "w-56 h-56 bg-gray-100 rounded-lg relative overflow-hidden border-2 border-gray-300",
  RESULT_CONTAINER: "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white rounded-lg border-2 border-gray-300 shadow-2xl z-50",
  LOADING_OVERLAY: "absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 rounded-lg z-10",
  ANIMAL_NAME_TAG: "absolute bottom-2 left-2 right-2 bg-white text-black text-center py-1 rounded",
} as const;