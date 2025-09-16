import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnimationStage,
  type Animal,
  type FusionResult,
} from "../../types/animal";
import { AnimalContainer } from "./AnimalContainer";
// import { ParticleSystem } from "./ParticleSystem";
import { ResultContainer } from "./ResultContainer";
// import { FusionMachine } from "./FusionMachine";
// import { FusionCards } from "./FusionCards";
import { motion } from "framer-motion";
// import { FusionMachine } from "./FusionMachine";

interface FusionAnimationProps {
  selectedAnimals: Animal[];
  isFusing: boolean;
  fusionResult: FusionResult | null;
  onStartFusion: () => void;
  hideControlButton?: boolean;
  onAnimationStageChange?: (stage: AnimationStage) => void;
}

export const FusionAnimation = ({
  selectedAnimals,
  isFusing,
  fusionResult,
  onStartFusion,
  hideControlButton,
  onAnimationStageChange,
}: FusionAnimationProps) => {
  const navigate = useNavigate();
  const [animationStage, setAnimationStage] = useState<AnimationStage>(
    AnimationStage.IDLE
  );

  // 애니메이션 상태 변경 시 부모에게 알림
  const updateAnimationStage = useCallback((stage: AnimationStage) => {
    setAnimationStage(stage);
    onAnimationStageChange?.(stage);
  }, [onAnimationStageChange]);
  // 파티클은 카드 연출로 대체되어 미사용 상태

  // isFusing 상태가 변경되면 애니메이션 시작
  // startAnimation은 아래에서 useCallback으로 정의되므로 의존성 경고를 피하려면 먼저 선언되어야 합니다.
  // fusionResult가 도착하고 화면에 표시된 후 사라짐 처리
  const handleResultDisplayed = useCallback(() => {
    // 결과가 실제로 화면에 표시된 후 5초 뒤 사라짐
    setTimeout(() => {
      updateAnimationStage(AnimationStage.DISAPPEARING);
    }, 5000);

    // 사라짐 애니메이션 후 완료 처리 (1초 추가)
    setTimeout(() => {
      updateAnimationStage(AnimationStage.COMPLETE);
    }, 6000);
  }, [updateAnimationStage]);

  useEffect(() => {
    if (fusionResult && animationStage === AnimationStage.ANIMAL_REVEAL) {
      handleResultDisplayed();
    }
  }, [fusionResult, animationStage, handleResultDisplayed]);

  const startAnimation = useCallback(async () => {
    // 1단계: 동물들이 중앙으로 집결
    updateAnimationStage(AnimationStage.PARTICLE_CONVERGENCE);

    // 2단계: 동물들이 페이드아웃 (1.5초 후)
    setTimeout(() => {
      updateAnimationStage(AnimationStage.PARTICLE_TRANSFORMATION);
    }, 1500);

    // 3단계: 기계 작동 (3.5초 후)
    setTimeout(() => {
      updateAnimationStage(AnimationStage.MACHINE_WORKING);
    }, 3500);

    // 4단계: 새 동물 등장 (4.5초 후)
    setTimeout(() => {
      updateAnimationStage(AnimationStage.ANIMAL_REVEAL);
    }, 4500);
  }, [updateAnimationStage]);

  useEffect(() => {
    if (isFusing && animationStage === AnimationStage.IDLE) {
      startAnimation();
    }
  }, [isFusing, animationStage, startAnimation]);

  // 파티클 생성 로직은 카드 결합 연출로 대체됨

  const handleGoHome = () => {
    navigate("/");
  };

  // 버튼 텍스트 결정 함수
  const getButtonText = () => {
    switch (animationStage) {
      case AnimationStage.IDLE:
        return "조합 시작";
      case AnimationStage.COMPLETE:
        return "홈으로 가기";
      default:
        return "조합 중...";
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900">
      {/* 선택된 동물 컨테이너들 */}
      {selectedAnimals.length > 0 && (
        <div className="absolute top-20 left-20">
          <AnimalContainer
            animal={selectedAnimals[0]}
            position="left"
            animationStage={animationStage}
          />
        </div>
      )}

      {selectedAnimals.length > 1 && (
        <div className="absolute top-20 right-20">
          <AnimalContainer
            animal={selectedAnimals[1]}
            position="right"
            animationStage={animationStage}
          />
        </div>
      )}

      {/* 카드 결합 연출은 비활성화 */}
      {/* <FusionCards
        selectedAnimals={selectedAnimals}
        fusionResult={fusionResult}
        animationStage={animationStage}
      /> */}

      {/* 기계/파티클 비활성화 */}
      {/* <FusionMachine animationStage={animationStage} particles={particles} /> */}

      {/* 결과 컨테이너 */}
      <ResultContainer
        fusionResult={fusionResult}
        animationStage={animationStage}
      />

      {/* 조합 버튼 (옵션) */}
      {!hideControlButton && (
        <motion.button
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 px-12 py-4 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white rounded-2xl font-bold text-xl shadow-2xl border border-white/20"
          onClick={
            animationStage === AnimationStage.COMPLETE
              ? handleGoHome
              : onStartFusion
          }
          disabled={isFusing && animationStage !== AnimationStage.COMPLETE}
          whileHover={{
            scale: 1.05,
            y: -2,
            boxShadow: "0 20px 40px rgba(139, 92, 246, 0.4)",
          }}
          whileTap={{
            scale: 0.98,
            y: 0,
          }}
          animate={{
            boxShadow:
              animationStage === AnimationStage.IDLE
                ? [
                    "0 0 0px rgba(139, 92, 246, 0)",
                    "0 0 30px rgba(139, 92, 246, 0.6)",
                    "0 0 0px rgba(139, 92, 246, 0)",
                  ]
                : "0 0 0px rgba(139, 92, 246, 0)",
            opacity:
              isFusing && animationStage !== AnimationStage.COMPLETE ? 0.7 : 1,
          }}
          transition={{
            boxShadow: {
              duration: 2,
              repeat: animationStage === AnimationStage.IDLE ? Infinity : 0,
              ease: "easeInOut",
            },
            scale: { type: "spring", stiffness: 400, damping: 17 },
            y: { type: "spring", stiffness: 400, damping: 17 },
          }}
        >
          <motion.span
            animate={{
              opacity:
                isFusing && animationStage !== AnimationStage.COMPLETE
                  ? [1, 0.5, 1]
                  : 1,
            }}
            transition={{
              duration: 1.5,
              repeat:
                isFusing && animationStage !== AnimationStage.COMPLETE
                  ? Infinity
                  : 0,
              ease: "easeInOut",
            }}
          >
            {getButtonText()}
          </motion.span>
        </motion.button>
      )}
    </div>
  );
};
