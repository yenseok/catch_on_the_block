import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnimationStage,
  type Animal,
  type FusionResult,
} from "../../types/animal";
import { AnimalContainer } from "./AnimalContainer";
import { ParticleSystem } from "./ParticleSystem";
import { ResultContainer } from "./ResultContainer";
import { motion } from "framer-motion";
import { FusionMachine } from "./FusionMachine";

interface FusionAnimationProps {
  selectedAnimals: Animal[];
  isFusing: boolean;
  fusionResult: FusionResult | null;
  onStartFusion: () => void;
}

export const FusionAnimation = ({
  selectedAnimals,
  isFusing,
  fusionResult,
  onStartFusion,
}: FusionAnimationProps) => {
  const navigate = useNavigate();
  const [animationStage, setAnimationStage] = useState<AnimationStage>(
    AnimationStage.IDLE
  );
  const [particles, setParticles] = useState<any[]>([]);

  // isFusing 상태가 변경되면 애니메이션 시작
  useEffect(() => {
    if (isFusing && animationStage === AnimationStage.IDLE) {
      startAnimation();
    }
  }, [isFusing, animationStage]);

  // fusionResult가 도착하면 완료 상태로
  useEffect(() => {
    if (fusionResult && animationStage === AnimationStage.ANIMAL_REVEAL) {
      // 새 동물이 등장한 후 완료 처리 (1초 지연)
      setTimeout(() => {
        setAnimationStage(AnimationStage.COMPLETE);
      }, 1000);
    }
  }, [fusionResult, animationStage]);

  const startAnimation = async () => {
    generateParticles();

    // 1단계: 동물 → 파티클 변환
    setAnimationStage(AnimationStage.PARTICLE_TRANSFORMATION);

    // 2단계: 파티클 중앙 집결 (2초 후)
    setTimeout(() => {
      setAnimationStage(AnimationStage.PARTICLE_CONVERGENCE);
    }, 2000);

    // 3단계: 기계 작동 (4초 후)
    setTimeout(() => {
      setAnimationStage(AnimationStage.MACHINE_WORKING);
    }, 4000);

    // 4단계: 새 동물 등장 (5초 후)
    setTimeout(() => {
      setAnimationStage(AnimationStage.ANIMAL_REVEAL);
    }, 5000);
  };

  const generateParticles = () => {
    const newParticles: any[] = [];
    const colors = [
      "#FF6B6B",
      "#4ECDC4",
      "#45B7D1",
      "#96CEB4",
      "#FFEAA7",
      "#A8E6CF",
      "#FF8B94",
      "#FFD93D",
      "#6BCF7F",
      "#4D96FF",
      "#9B59B6",
      "#E67E22",
      "#F39C12",
      "#1ABC9C",
      "#E74C3C",
    ];

    // 화면 중앙 계산
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    // 각 동물당 80개 파티클 (총 160개)
    for (let animalIndex = 0; animalIndex < 2; animalIndex++) {
      // 동물 컨테이너 위치 계산 (더 정확한 위치)
      const containerX = animalIndex === 0 ? centerX - 200 : centerX + 200;
      const containerY = 180; // 상단 컨테이너 위치

      for (let i = 0; i < 80; i++) {
        // 컨테이너 영역 내에서 랜덤 시작점
        const startX = containerX + (Math.random() - 0.5) * 180;
        const startY = containerY + (Math.random() - 0.5) * 180;

        newParticles.push({
          id: `${animalIndex}-${i}`,
          startX,
          startY,
          targetX: centerX + (Math.random() - 0.5) * 50, // 중앙에 약간의 분산
          targetY: centerY - 50,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: Math.random() * 12 + 6,
          delay: Math.random() * 800,
          animalIndex,
        });
      }
    }

    setParticles(newParticles);
  };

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
    <div className="relative w-full h-screen overflow-hidden bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      {/* 상단 동물 컨테이너들 */}
      <div className="flex justify-center items-center gap-16 pt-16">
        {selectedAnimals && selectedAnimals.length >= 2 ? (
          <>
            <AnimalContainer
              animal={selectedAnimals[0]}
              position="left"
              animationStage={animationStage}
            />
            <AnimalContainer
              animal={selectedAnimals[1]}
              position="right"
              animationStage={animationStage}
            />
          </>
        ) : (
          <div className="text-center">
            <p className="text-gray-600">동물을 선택해주세요</p>
          </div>
        )}
      </div>

      {/* 파티클 시스템 */}
      {animationStage !== AnimationStage.MACHINE_WORKING &&
        animationStage !== AnimationStage.ANIMAL_REVEAL &&
        animationStage !== AnimationStage.COMPLETE && (
          <ParticleSystem
            particles={particles}
            animationStage={animationStage}
          />
        )}

      {/* 기계 */}
      <FusionMachine animationStage={animationStage} particles={particles} />

      {/* 결과 컨테이너 */}
      <ResultContainer
        fusionResult={fusionResult}
        animationStage={animationStage}
      />

      {/* 조합 버튼 */}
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
    </div>
  );
};
