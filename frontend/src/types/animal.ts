export interface Animal {
  id: number;
  name: string;
  glbUrl: string;
}

export interface FusionResult {
  userAnimalId: number;
  animalImageId: number;
  imagePath: string;
  isNft: boolean;
}

export enum AnimationStage {
  IDLE = 'idle',
  PARTICLE_TRANSFORMATION = 'particle_transformation', // 동물 → 파티클 변환
  PARTICLE_CONVERGENCE = 'particle_convergence',       // 파티클 중앙 집결
  ANIMAL_REVEAL = 'animal_reveal',                    // 새 동물 등장
  COMPLETE = 'complete'                               // 완료
}
