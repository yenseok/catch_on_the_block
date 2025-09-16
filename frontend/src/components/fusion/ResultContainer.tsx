import { AnimationStage } from "../../types/animal";
import type { FusionResult } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";
import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";

interface ResultContainerProps {
  fusionResult: FusionResult | null;
  animationStage: AnimationStage;
}

export const ResultContainer = ({
  fusionResult,
  animationStage,
}: ResultContainerProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [layoutReady, setLayoutReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const shouldShow =
    animationStage === AnimationStage.ANIMAL_REVEAL ||
    animationStage === AnimationStage.COMPLETE;

  // 레이아웃 완료 감지
  useEffect(() => {
    if (shouldShow && containerRef.current) {
      setLayoutReady(false);

      // 애니메이션이 완료될 때까지 기다린 후 GLB 렌더링
      const layoutTimer = setTimeout(() => {
        setLayoutReady(true);
      }, 1000); // 애니메이션 완료 후

      return () => clearTimeout(layoutTimer);
    }
  }, [shouldShow]);

  useEffect(() => {
    if (fusionResult && layoutReady) {
      setIsLoading(true);
      // GLB 로딩을 위한 지연
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [fusionResult, layoutReady]);

  if (!shouldShow) {
    return null;
  }

  console.log("ResultContainer - fusionResult:", fusionResult);
  console.log("ResultContainer - imagePath:", fusionResult?.imagePath);

  return (
    <motion.div
      ref={containerRef}
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-white rounded-lg border-2 border-gray-300 shadow-2xl z-50"
      style={{ minWidth: "320px", minHeight: "320px" }}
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
        stiffness: 150,
        damping: 25,
        delay: 0.5,
      }}
    >
      {fusionResult && (
        <div className="w-full h-full flex items-center justify-center relative">
          {(!layoutReady || isLoading) && (
            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 rounded-lg z-10">
              <div className="text-gray-600">
                {!layoutReady ? "준비 중..." : "로딩 중..."}
              </div>
            </div>
          )}
          {layoutReady && (
            <div className="w-full h-full relative">
              <GLBViewerByChoi
                glbUrl={fusionResult.imagePath}
                width="100%"
                height="100%"
              />
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};
