export interface Particle {
  id: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  color: string;
  size: number;
  delay: number;
  animalIndex: number;
}

export interface GLBViewerProps {
  glbUrl: string;
  width?: string;
  height?: string;
  className?: string;
}

export interface AnimationTimers {
  particleTransformation?: NodeJS.Timeout;
  particleConvergence?: NodeJS.Timeout;
  machineWorking?: NodeJS.Timeout;
  animalReveal?: NodeJS.Timeout;
}