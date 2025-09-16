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
  const isTransforming =
    animationStage === AnimationStage.PARTICLE_TRANSFORMATION;
  const shouldHide = [
    AnimationStage.PARTICLE_CONVERGENCE,
    AnimationStage.MACHINE_WORKING,
    AnimationStage.ANIMAL_REVEAL,
    AnimationStage.COMPLETE,
  ].includes(animationStage);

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
      <GLBViewerByChoi glbUrl={animal.glbUrl} width="100%" height="100%" />

      <div className="absolute bottom-2 left-2 right-2 bg-white text-black text-center py-1 rounded">
        {animal.name}
      </div>
    </motion.div>
  );
};
