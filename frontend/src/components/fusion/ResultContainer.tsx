import { AnimationStage } from "../../types/animal";
import type { FusionResult } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";
import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

interface ResultContainerProps {
  fusionResult: FusionResult | null;
  animationStage: AnimationStage;
  onCloseResult?: () => void;
}

export const ResultContainer = ({
  fusionResult,
  animationStage,
  onCloseResult,
}: ResultContainerProps) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [layoutReady, setLayoutReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const shouldShow =
    animationStage === AnimationStage.ANIMAL_REVEAL ||
    animationStage === AnimationStage.DISAPPEARING;

  const isDisappearing = animationStage === AnimationStage.DISAPPEARING;

  console.log(
    "ResultContainer - animationStage:",
    animationStage,
    "shouldShow:",
    shouldShow
  );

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

  if (!shouldShow || !fusionResult) {
    return null;
  }

  return (
    <motion.div
      ref={containerRef}
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-slate-800/90 backdrop-blur-sm rounded-lg border-2 border-emerald-400/80 shadow-2xl shadow-emerald-400/40 z-50"
      style={{ minWidth: "320px", minHeight: "320px" }}
      initial={{
        scale: 0,
        opacity: 0,
        y: 20,
      }}
      animate={{
        scale: isDisappearing ? 0 : 1,
        opacity: isDisappearing ? 0 : 1,
        y: isDisappearing ? -20 : 0,
      }}
      transition={{
        type: "spring",
        stiffness: 150,
        damping: 25,
        delay: isDisappearing ? 0 : 0.5,
        duration: isDisappearing ? 1 : undefined,
      }}
    >
      {fusionResult && (
        <div className="w-full h-full flex items-center justify-center relative">
          {/* 결과 컨테이너 상단 패널 */}
          <div className="absolute top-0 left-0 right-0 bg-slate-900/90 border-b border-emerald-400/50 p-3 z-20 rounded-t-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-emerald-400 text-sm font-mono">
                  FUSION RESULT
                </span>
              </div>
              <div className="text-emerald-300/80 text-xs font-mono">
                ID: #{fusionResult.userAnimalId}
              </div>
            </div>
          </div>

          {(!layoutReady || isLoading) && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 rounded-lg z-10">
              <div className="text-emerald-400 font-mono">
                {!layoutReady ? "INITIALIZING..." : "PROCESSING..."}
              </div>
            </div>
          )}
          {layoutReady && (
            <div className="w-full h-full relative pt-12 pb-12">
              <GLBViewerByChoi
                glbUrl={fusionResult.imagePath}
                width="100%"
                height="100%"
              />
            </div>
          )}

          {/* 결과 컨테이너 하단 패널 */}
          <div className="absolute bottom-0 left-0 right-0 bg-slate-900/90 border-t border-emerald-400/50 p-3 z-20 rounded-b-lg">
            <div className="text-emerald-400 text-center text-sm font-mono mb-2">
              SPECIMEN #{fusionResult.userAnimalId}
            </div>
            <div className="text-emerald-300/60 text-center text-xs font-mono mb-3">
              {fusionResult.isNft ? "NFT CERTIFIED" : "PROTOTYPE"}
            </div>

            {/* 인벤토리 저장 버튼 */}
            <motion.button
              onClick={() => {
                onCloseResult?.();
                navigate("/inventory");
              }}
              className="w-full py-2 px-4 bg-gradient-to-r from-emerald-600 to-cyan-600 text-white rounded-lg font-mono text-sm border border-emerald-400/50 hover:from-emerald-500 hover:to-cyan-500 transition-all duration-200"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center justify-center space-x-2">
                <div className="w-2 h-2 bg-emerald-300 rounded-full"></div>
                <span>GO TO INVENTORY</span>
              </div>
            </motion.button>
          </div>
        </div>
      )}
    </motion.div>
  );
};
