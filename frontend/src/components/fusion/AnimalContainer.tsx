import React from "react";
import { motion } from "framer-motion";
import { type Animal, AnimationStage } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";

interface AnimalContainerProps {
  animal: Animal;
  position: "left" | "right";
  animationStage: AnimationStage;
}

export const AnimalContainer = ({
  animal,
  animationStage,
}: AnimalContainerProps) => {
  const isTransforming = animationStage === AnimationStage.PARTICLE_TRANSFORMATION;
  const shouldHide = [
    AnimationStage.PARTICLE_CONVERGENCE,
    AnimationStage.SPHERE_FORMATION,
    AnimationStage.SPHERE_BREAK,
    AnimationStage.ANIMAL_REVEAL,
    AnimationStage.COMPLETE
  ].includes(animationStage);

  return (
    <motion.div
      className="w-56 h-56 bg-gradient-to-br from-blue-50 to-purple-100 rounded-2xl relative overflow-hidden shadow-2xl border border-white/50"
      animate={{
        scale: isTransforming ? [1, 1.1, 0.8, 0] : shouldHide ? 0 : 1,
        opacity: isTransforming ? [1, 0.8, 0.3, 0] : shouldHide ? 0 : 1,
        y: isTransforming ? [0, -10, 10, 30] : shouldHide ? 20 : 0,
        rotate: isTransforming ? [0, 2, -2, 5] : 0,
        filter: isTransforming ? [
          "blur(0px)",
          "blur(2px)",
          "blur(8px)",
          "blur(20px)"
        ] : "blur(0px)"
      }}
      transition={{
        duration: isTransforming ? 2 : 0.8,
        ease: [0.25, 0.1, 0.25, 1],
        times: isTransforming ? [0, 0.3, 0.7, 1] : undefined
      }}
    >
      <GLBViewerByChoi glbUrl={animal.glbUrl} width="100%" height="100%" />

      {/* 동물 이름 */}
      <motion.div
        className="absolute bottom-3 left-3 right-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-base font-semibold text-center py-2 rounded-xl shadow-lg"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
      >
        {animal.name}
      </motion.div>
    </motion.div>
  );
};
