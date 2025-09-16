import { motion } from "framer-motion";
import { type Animal, AnimationStage } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";
import { useState, useEffect } from "react";

interface AnimalContainerProps {
  animal: Animal;
  position: "left" | "right";
  animationStage: AnimationStage;
}

export const AnimalContainer = ({
  animal,
  animationStage,
}: AnimalContainerProps) => {
  const [glbReady, setGlbReady] = useState(false);

  const isTransforming =
    animationStage === AnimationStage.PARTICLE_TRANSFORMATION;
  const shouldHide = [
    AnimationStage.PARTICLE_CONVERGENCE,
    AnimationStage.MACHINE_WORKING,
    AnimationStage.ANIMAL_REVEAL,
    AnimationStage.COMPLETE,
  ].includes(animationStage);

  // GLB 로딩 지연
  useEffect(() => {
    const timer = setTimeout(() => {
      setGlbReady(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      className="w-56 h-56 bg-gray-100 rounded-lg relative overflow-hidden border-2 border-gray-300"
      animate={{
        scale: isTransforming ? [1, 1.1, 0.8, 0] : shouldHide ? 0 : 1,
        opacity: isTransforming ? [1, 0.8, 0.3, 0] : shouldHide ? 0 : 1,
      }}
      transition={{
        duration: isTransforming ? 2 : 0.8,
      }}
    >
      {glbReady ? (
        <GLBViewerByChoi glbUrl={animal.glbUrl} width="100%" height="100%" />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gray-50">
          <div className="text-gray-500 text-sm">로딩 중...</div>
        </div>
      )}

      <div className="absolute bottom-2 left-2 right-2 bg-white text-black text-center py-1 rounded">
        {animal.name}
      </div>
    </motion.div>
  );
};
