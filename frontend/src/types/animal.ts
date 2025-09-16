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
  IDLE = "idle",
  PARTICLE_TRANSFORMATION = "particle_transformation", // 동물 → 파티클 변환
  PARTICLE_CONVERGENCE = "particle_convergence", // 파티클 중앙 집결
  CREATING = "creating", // 생성 단계
  MACHINE_WORKING = "machine_working", // 기계 작동 단계
  ANIMAL_REVEAL = "animal_reveal", // 새 동물 등장
  DISAPPEARING = "disappearing", // 결과 동물 사라짐
  COMPLETE = "complete", // 완료
}
