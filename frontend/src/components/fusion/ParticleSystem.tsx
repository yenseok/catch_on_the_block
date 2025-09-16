import { motion } from "framer-motion";
import { AnimationStage } from "../../types/animal";

interface ParticleSystemProps {
  particles: any[];
  animationStage: AnimationStage;
}

export const ParticleSystem = ({
  particles,
  animationStage,
}: ParticleSystemProps) => {
  const isConverging = animationStage === AnimationStage.PARTICLE_CONVERGENCE;
  const isMachineWorking = animationStage === AnimationStage.MACHINE_WORKING;
  const isRevealing = animationStage === AnimationStage.ANIMAL_REVEAL;

  // 파티클 위치 계산 함수들
  const getParticleX = (particle: any) => {
    if (isConverging || isMachineWorking) return particle.targetX;
    if (isRevealing) return particle.targetX; // 결과 등장 시 그대로 유지
    return particle.startX;
  };

  const getParticleY = (particle: any) => {
    if (isConverging) return particle.targetY;
    if (isMachineWorking) return particle.targetY - 50;
    if (isRevealing) return particle.targetY; // 결과 등장 시 그대로 유지
    return particle.startY;
  };

  const getParticleScale = (particle: any) => {
    if (isRevealing) return 0; // 결과 등장 시 사라짐
    if (isMachineWorking) return 0.3; // 기계에 흡수될 떄 작아짐
    return isConverging ? 1 : 0;
  };

  const getParticleOpacity = () => {
    if (isRevealing) return 0; // 결과 등장 시 사라짐
    if (isMachineWorking) return 0.5; // 기계 작동 중 희미해짐
    return isConverging ? 1 : 0;
  };

  const getParticleAnimationDuration = () => {
    if (isConverging) return 2;
    if (isMachineWorking) return 1.5;
    if (isRevealing) return 0.8;
    return 1.0;
  };

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* 파티클들 */}
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full shadow-lg"
          style={{
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            boxShadow: `0 0 ${particle.size * 2}px ${particle.color}40`,
            filter: isMachineWorking ? "blur(1px)" : "blur(0.5px)",
          }}
          initial={{
            x: particle.startX,
            y: particle.startY,
            scale: 0,
            opacity: 0,
          }}
          animate={{
            x: getParticleX(particle),
            y: getParticleY(particle),
            scale: getParticleScale(particle),
            opacity: getParticleOpacity(),
            rotate: isMachineWorking ? [0, 360, 720] : 0,
          }}
          transition={{
            delay: particle.delay / 1000,
            duration: getParticleAnimationDuration(),
            ease: isMachineWorking ? "easeIn" : [0.25, 0.1, 0.25, 1],
            type: "spring",
            stiffness: isMachineWorking ? 200 : 120,
            damping: isMachineWorking ? 30 : 20,
            rotate: {
              duration: isMachineWorking ? 2 : 0,
              ease: "linear",
            },
          }}
        />
      ))}
    </div>
  );
};
