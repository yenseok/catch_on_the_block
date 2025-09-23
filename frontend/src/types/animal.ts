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

// enum 대신 const assertion 사용
export const AnimationStage = {
  IDLE: "idle",
  PARTICLE_TRANSFORMATION: "particle_transformation",
  PARTICLE_CONVERGENCE: "particle_convergence",
  CREATING: "creating",
  MACHINE_WORKING: "machine_working",
  ANIMAL_REVEAL: "animal_reveal",
  DISAPPEARING: "disappearing",
  COMPLETE: "complete",
} as const;

export type AnimationStage = typeof AnimationStage[keyof typeof AnimationStage];