import { useEffect, useState } from "react";
import type { Animal, FusionResult } from "../../types/animal";
import { AnimalContainer } from "./AnimalContainer";
import { ParticleSystem } from "./ParticleSystem";
import { PipeSystem } from "./PipeSystem";
import { FusionMixer } from "./FusionMixer";
import { ResultContainer } from "./ResultContainer";
import { motion } from 'framer-motion';

// 애니메이션 단계
export enum AnimationStage {
    IDLE = 'idle',
    DISSOLVING = 'dissolving',
    FLOWING = 'flowing',
    MIXING = 'mixing',
    CREATING = 'creating',
    COMPLETE = 'complete'
  }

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
    const [animationStage, setAnimationStage] = useState<AnimationStage>(AnimationStage.IDLE);
    const [particles, setParticles] = useState<any[]>([]);
  
    // isFusing 상태가 변경되면 애니메이션 시작
    useEffect(() => {
      if (isFusing && animationStage === AnimationStage.IDLE) {
        startAnimation();
      }
    }, [isFusing]);
  
    // fusionResult가 도착하면 완료 상태로
    useEffect(() => {
      if (fusionResult && animationStage !== AnimationStage.COMPLETE) {
        setAnimationStage(AnimationStage.COMPLETE);
      }
    }, [fusionResult]);
  
    const startAnimation = async () => {
      // 1단계: 동물 해체
      setAnimationStage(AnimationStage.DISSOLVING);
      generateParticles();
      
      // 2단계: 구슬 흐름 (1초 후)
      setTimeout(() => setAnimationStage(AnimationStage.FLOWING), 1000);
      
      // 3단계: 믹싱 (3초 후)
      setTimeout(() => setAnimationStage(AnimationStage.MIXING), 3000);
      
      // 4단계: 생성 중 (5초 후)
      setTimeout(() => setAnimationStage(AnimationStage.CREATING), 5000);
    };
  
    const generateParticles = () => {
      const newParticles: any[] = [];
      const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7'];
      
      // 각 동물당 30개 파티클
      for (let animalIndex = 0; animalIndex < 2; animalIndex++) {
        for (let i = 0; i < 30; i++) {
          newParticles.push({
            id: `${animalIndex}-${i}`,
            x: animalIndex === 0 ? 200 : 600,
            y: 100,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4,
            delay: Math.random() * 500
          });
        }
      }
      
      setParticles(newParticles);
    };
  
    const handleReset = () => {
      setAnimationStage(AnimationStage.IDLE);
      setParticles([]);
    };
  
    return (
      <div className="relative w-full h-screen overflow-hidden">
        {/* 상단 동물 컨테이너들 */}
        <div className="flex justify-between items-center px-20 pt-10">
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
        </div>
  
        {/* 파티클 시스템 */}
        <ParticleSystem
          particles={particles}
          animationStage={animationStage}
        />
  
        {/* 파이프 시스템 */}
        <PipeSystem animationStage={animationStage} />
  
        {/* 믹서 (깔때기) */}
        <FusionMixer animationStage={animationStage} />
  
        {/* 결과 컨테이너 */}
        <ResultContainer
          fusionResult={fusionResult}
          animationStage={animationStage}
        />
  
        {/* 조합 버튼 */}
        <motion.button
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 px-8 py-3 bg-purple-600 text-white rounded-lg font-bold text-lg"
          onClick={animationStage === AnimationStage.COMPLETE ? handleReset : onStartFusion}
          disabled={isFusing && animationStage !== AnimationStage.COMPLETE}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {getButtonText()}
        </motion.button>
  
        {/* 상태 표시 */}
        <div className="absolute top-5 left-5 bg-white/80 rounded-lg p-3">
          <p className="text-sm font-medium">
            상태: {animationStage.toUpperCase()}
          </p>
        </div>
      </div>
    );
  
    function getButtonText() {
      switch (animationStage) {
        case AnimationStage.IDLE:
          return '조합 시작!';
        case AnimationStage.COMPLETE:
          return '새로운 조합';
        default:
          return '조합 중...';
      }
    }
  };

  return <div></div>;
};
