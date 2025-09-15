import React from "react";
import { motion } from "framer-motion";
import { GLBViewer } from "../GLBViewer";
import { Animal } from "../../types/animal";
import { AnimationStage } from "./FusionAnimation";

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
  return (
    <motion.div
      className="w-40 h-40 bg-gray-200 rounded-lg relative overflow-hidden"
      animate={{
        scale: animationStage === AnimationStage.DISSOLVING ? 0 : 1,
        opacity: animationStage === AnimationStage.DISSOLVING ? 0 : 1,
      }}
      transition={{ duration: 1, ease: "easeInOut" }}
    >
      <GLBViewer glbUrl={animal.glbUrl} width="100%" height="100%" />

      {/* 동물 이름 */}
      <div className="absolute bottom-2 left-2 right-2 bg-black/50 text-white text-sm text-center rounded">
        {animal.name}
      </div>
    </motion.div>
  );
};
