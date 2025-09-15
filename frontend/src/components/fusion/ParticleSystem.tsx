import { motion, AnimatePresence } from "framer-motion";
import { AnimationStage } from "./FusionAnimation";

interface ParticleSystemProps {
  particles: any[];
  animationStage: AnimationStage;
}

export const ParticleSystem = ({
  particles,
  animationStage,
}: ParticleSystemProps) => {
  return (
    <AnimatePresence>
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full"
          style={{
            width: particle.size,
            height: particle.size,
            backgroundColor: particle.color,
            boxShadow: `0 0 ${particle.size}px ${particle.color}50`,
            zIndex: 10,
          }}
          initial={{ x: particle.x, y: particle.y, scale: 0 }}
          animate={{
            x:
              animationStage === AnimationStage.FLOWING
                ? [
                    particle.x,
                    particle.x + (particle.x < 400 ? 100 : -100),
                    400,
                  ]
                : particle.x,
            y:
              animationStage === AnimationStage.FLOWING
                ? [particle.y, 200, 350]
                : particle.y,
            scale: animationStage === AnimationStage.MIXING ? 0 : 1,
            opacity: animationStage === AnimationStage.MIXING ? 0 : 1,
          }}
          transition={{
            duration: 2,
            delay: particle.delay / 1000,
            ease: "easeInOut",
            times: [0, 0.5, 1],
          }}
        />
      ))}
    </AnimatePresence>
  );
};
