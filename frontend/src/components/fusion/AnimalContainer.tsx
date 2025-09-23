import { motion } from "framer-motion";
import { type Animal, AnimationStage } from "../../types/animal";
import { GLBViewer } from "../../utils/GLBViewer";
import { useState, useEffect } from "react";

interface AnimalContainerProps {
  animal: Animal;
  position: "left" | "right";
  animationStage: AnimationStage;
}

export const AnimalContainer = ({
  animal,
  position,
  animationStage,
}: AnimalContainerProps) => {
  const [glbReady, setGlbReady] = useState(false);

  const isConverging = animationStage === AnimationStage.PARTICLE_CONVERGENCE;
  const isTransforming =
    animationStage === AnimationStage.PARTICLE_TRANSFORMATION;
  // const shouldHide = [
  //   AnimationStage.MACHINE_WORKING,
  //   AnimationStage.ANIMAL_REVEAL,
  //   AnimationStage.DISAPPEARING,
  //   AnimationStage.COMPLETE,
  // ].includes(animationStage);

  const shouldHide = ([
  AnimationStage.MACHINE_WORKING,
  AnimationStage.ANIMAL_REVEAL,
  AnimationStage.DISAPPEARING,
  AnimationStage.COMPLETE,
] as AnimationStage[]).includes(animationStage);

  // GLB 로딩 지연
  useEffect(() => {
    const timer = setTimeout(() => {
      setGlbReady(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      className="w-56 h-56 bg-slate-800/80 backdrop-blur-sm rounded-lg relative overflow-hidden border-2 border-emerald-400/60 shadow-lg shadow-emerald-400/20"
      animate={{
        x: isConverging ? (position === "left" ? 150 : -150) : 0,
        y: isConverging ? 50 : 0,
        scale: isTransforming ? [1, 0.9, 0.7, 0] : shouldHide ? 0 : 1,
        opacity: isTransforming ? [1, 0.8, 0.3, 0] : shouldHide ? 0 : 1,
      }}
      transition={{
        x: { duration: 1.5, ease: "easeInOut" },
        y: { duration: 1.5, ease: "easeInOut" },
        scale: { duration: isTransforming ? 2 : 0.8 },
        opacity: { duration: isTransforming ? 2 : 0.8 },
      }}
    >
      {glbReady ? (
        <GLBViewer glbUrl={animal.glbUrl} width="100%" height="100%" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-slate-900/60">
          <div className="text-emerald-400 text-sm font-mono">LOADING...</div>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 bg-slate-900/90 border-t border-emerald-400/30 p-2 text-emerald-400 text-center text-sm font-mono">
        {animal.name.toUpperCase()}
      </div>
    </motion.div>
  );
};
