import { PARTICLE_CONFIG, PARTICLE_COLORS } from '../constants/fusion';
import type { Particle } from '../types/fusion';

/**
 * GLB URL을 정규화하는 함수
 */
export const normalizeGlbUrl = (glbUrl: string): string => {
  if (glbUrl.startsWith("/") || glbUrl.startsWith("http")) {
    return glbUrl;
  }
  return `/assets/${glbUrl}`;
};

/**
 * 파티클 생성 함수
 */
export const generateParticles = (): Particle[] => {
  const particles: Particle[] = [];
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;

  for (let animalIndex = 0; animalIndex < PARTICLE_CONFIG.TOTAL_ANIMALS; animalIndex++) {
    const containerX = animalIndex === 0
      ? centerX - PARTICLE_CONFIG.CONTAINER_OFFSET
      : centerX + PARTICLE_CONFIG.CONTAINER_OFFSET;

    for (let i = 0; i < PARTICLE_CONFIG.PARTICLES_PER_ANIMAL; i++) {
      const startX = containerX + (Math.random() - 0.5) * 180;
      const startY = PARTICLE_CONFIG.CONTAINER_Y_POSITION + (Math.random() - 0.5) * 180;

      particles.push({
        id: `${animalIndex}-${i}`,
        startX,
        startY,
        targetX: centerX + (Math.random() - 0.5) * PARTICLE_CONFIG.SPREAD_RANGE,
        targetY: centerY - 50,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
        size: Math.random() * (PARTICLE_CONFIG.PARTICLE_SIZE_RANGE.MAX - PARTICLE_CONFIG.PARTICLE_SIZE_RANGE.MIN) + PARTICLE_CONFIG.PARTICLE_SIZE_RANGE.MIN,
        delay: Math.random() * PARTICLE_CONFIG.DELAY_RANGE,
        animalIndex,
      });
    }
  }

  return particles;
};

/**
 * 애니메이션 단계별 버튼 텍스트 반환
 */
export const getButtonText = (stage: string): string => {
  switch (stage) {
    case "IDLE":
      return "조합 시작";
    case "COMPLETE":
      return "홈으로 가기";
    default:
      return "조합 중...";
  }
};

/**
 * 애니메이션 단계별 파티클 표시 여부 확인
 */
export const shouldShowParticles = (stage: string): boolean => {
  // PARTICLE_TRANSFORMATION과 PARTICLE_CONVERGENCE 단계에서만 파티클 표시
  return ["PARTICLE_TRANSFORMATION", "PARTICLE_CONVERGENCE"].includes(stage);
};

/**
 * 동물 컨테이너 숨김 여부 확인
 */
export const shouldHideAnimalContainer = (stage: string): boolean => {
  return ["PARTICLE_CONVERGENCE", "MACHINE_WORKING", "ANIMAL_REVEAL", "COMPLETE"].includes(stage);
};

/**
 * 동물 컨테이너 변환 중 여부 확인
 */
export const isAnimalContainerTransforming = (stage: string): boolean => {
  return stage === "PARTICLE_TRANSFORMATION";
};

/**
 * 결과 컨테이너 표시 여부 확인
 */
export const shouldShowResultContainer = (stage: string): boolean => {
  return ["ANIMAL_REVEAL", "COMPLETE"].includes(stage);
};