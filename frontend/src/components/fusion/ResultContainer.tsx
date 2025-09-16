import { AnimationStage } from "../../types/animal";
import type { FusionResult } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

interface ResultContainerProps {
  fusionResult: FusionResult | null;
  animationStage: AnimationStage;
}

export const ResultContainer = ({
  fusionResult,
  animationStage,
}: ResultContainerProps) => {
  const [isLoading, setIsLoading] = useState(true);

  const shouldShow =
    animationStage === AnimationStage.ANIMAL_REVEAL ||
    animationStage === AnimationStage.COMPLETE;

  useEffect(() => {
    if (fusionResult) {
      setIsLoading(true);
      // GLB 로딩을 위한 짧은 지연
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [fusionResult]);

  if (!shouldShow) {
    return null;
  }

  console.log("ResultContainer - fusionResult:", fusionResult);
  console.log("ResultContainer - imagePath:", fusionResult?.imagePath);

  return (
    <motion.div
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white rounded-lg border-2 border-gray-300 shadow-2xl z-50"
      initial={{
        scale: 0,
        opacity: 0,
        y: 20,
      }}
      animate={{
        scale: 1,
        opacity: 1,
        y: 0,
      }}
      transition={{
        type: "spring",
        stiffness: 200,
        damping: 20,
        delay: 0.3,
      }}
    >
      {fusionResult && (
        <div className="w-full h-full flex items-center justify-center relative">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 rounded-lg z-10">
              <div className="text-gray-600">로딩 중...</div>
            </div>
          )}
          <div className="w-full h-full relative">
            <GLBViewerByChoi
              glbUrl={fusionResult.imagePath}
              width="100%"
              height="100%"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
};
