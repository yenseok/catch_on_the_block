import { useState, useEffect, useCallback, useRef } from 'react';
import { AnimationStage } from '../types/animal';
import type { Particle, AnimationTimers } from '../types/fusion';
import { generateParticles } from '../utils/fusionUtils';
import { FUSION_TIMING } from '../constants/fusion';

interface UseFusionAnimationProps {
  isFusing: boolean;
  fusionResult: any;
}

export const useFusionAnimation = ({ isFusing, fusionResult }: UseFusionAnimationProps) => {
  const [animationStage, setAnimationStage] = useState<AnimationStage>(AnimationStage.IDLE);
  const [particles, setParticles] = useState<Particle[]>([]);
  const timersRef = useRef<AnimationTimers>({});

  // 타이머 정리 함수
  const clearAllTimers = useCallback(() => {
    Object.values(timersRef.current).forEach(timer => {
      if (timer) clearTimeout(timer);
    });
    timersRef.current = {};
  }, []);

  // 애니메이션 시작
  const startAnimation = useCallback(() => {
    clearAllTimers();

    const newParticles = generateParticles();
    setParticles(newParticles);

    // 1단계: 동물 → 파티클 변환
    setAnimationStage(AnimationStage.PARTICLE_TRANSFORMATION);

    // 2단계: 파티클 중앙 집결
    timersRef.current.particleConvergence = setTimeout(() => {
      setAnimationStage(AnimationStage.PARTICLE_CONVERGENCE);
    }, FUSION_TIMING.PARTICLE_TRANSFORMATION);

    // 3단계: 기계 작동
    timersRef.current.machineWorking = setTimeout(() => {
      setAnimationStage(AnimationStage.MACHINE_WORKING);
    }, FUSION_TIMING.PARTICLE_CONVERGENCE);

    // 4단계: 새 동물 등장
    timersRef.current.animalReveal = setTimeout(() => {
      setAnimationStage(AnimationStage.ANIMAL_REVEAL);
    }, FUSION_TIMING.MACHINE_WORKING);
  }, [clearAllTimers]);

  // isFusing 상태 변화 감지
  useEffect(() => {
    if (isFusing && animationStage === AnimationStage.IDLE) {
      startAnimation();
    }
  }, [isFusing, animationStage, startAnimation]);

  // fusionResult 도착 시 완료 처리
  useEffect(() => {
    if (fusionResult && animationStage === AnimationStage.ANIMAL_REVEAL) {
      const timer = setTimeout(() => {
        setAnimationStage(AnimationStage.COMPLETE);
      }, FUSION_TIMING.ANIMAL_REVEAL_DELAY);

      return () => clearTimeout(timer);
    }
  }, [fusionResult, animationStage]);

  // 컴포넌트 언마운트 시 타이머 정리
  useEffect(() => {
    return clearAllTimers;
  }, [clearAllTimers]);

  return {
    animationStage,
    particles,
  };
};