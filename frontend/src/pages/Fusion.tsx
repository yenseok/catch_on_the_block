<<<<<<< HEAD:frontend/src/pages/FusionPage.tsx
export default function FusionPage() {
  return <div>fusionpage입니다.</div>;
=======
import { useNavigate } from "react-router-dom";
import { useAnimalStore } from "../stores/animalStore";
import { useState, useEffect } from "react";
import { fusionApi } from "../api/fusionApi";
import type { FusionResult } from "../types/animal";
import { AnimationStage } from "../types/animal";
import { FusionAnimation } from "../components/fusion/FusionAnimation";
import {
  FusionControlPanel,
  FusionInventoryPanel,
  FusionProgressBar,
} from "../components/fusion";
import Header from "../components/common/Header";

export default function FusionPage() {
  const navigate = useNavigate();
  const { selectedAnimals, setTestAnimals, clearSelectedAnimals } = useAnimalStore();
  const [isFusing, setIsFusing] = useState(false);
  const [fusionResult, setFusionResult] = useState<FusionResult | null>(null);
  const [animationStage, setAnimationStage] = useState<AnimationStage>(AnimationStage.IDLE);

  // 애니메이션 완료 시 수동 초기화
  useEffect(() => {
    if (animationStage === AnimationStage.COMPLETE) {
      // 완료 상태에서 1초 후 자동으로 모든 데이터 초기화
      const timer = setTimeout(() => {
        clearSelectedAnimals(); // 선택된 동물 초기화
        setFusionResult(null);   // 융합 결과 초기화
        setIsFusing(false);      // 융합 상태 초기화
        setAnimationStage(AnimationStage.IDLE); // 애니메이션 상태 초기화
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [animationStage, clearSelectedAnimals]);

  const handleAnimationStageChange = (stage: AnimationStage) => {
    setAnimationStage(stage);
  };

  const handleStartFusion = async () => {
    if (isFusing || selectedAnimals.length !== 2) return;

    setIsFusing(true);
    try {
      const resData = await fusionApi.fuseAnimals(
        selectedAnimals[0].id,
        selectedAnimals[1].id,
        1 // 임시 userId입니다. 추후에 변경해야합니다.
      );

      console.log("FusionPage.tsx의 handleStartFusion의 res는", resData);

      setFusionResult(resData.result);

      setIsFusing(false);
    } catch (error) {
      console.error("FusionPage.tsx의 handleStartFusion에서 에러 발생 ", error);

      setTimeout(() => {
        const mockResult: FusionResult = {
          userAnimalId: 3,
          animalImageId: 3,
          imagePath: "/assets/horse.glb",
          isNft: false,
        };
        setFusionResult(mockResult);
        setIsFusing(false);
      }, 2000);
    }
  };

  return (
    <div className="h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden flex flex-col">
      {/* 공통 헤더 */}
      <Header onGoHome={() => navigate("/")} />
      {/* Header spacer: match Header height so page starts below it */}
      <div aria-hidden className="h-[80px] flex-shrink-0" />
      {/* 실험실 배경 효과 */}
      <div className="absolute inset-0 opacity-20">
        {/* 격자 패턴 */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
            linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)
          `,
            backgroundSize: "50px 50px",
          }}
        ></div>

        {/* 원형 스캔 라인 */}
        <div className="absolute top-20 left-20 w-96 h-96 border border-emerald-400/30 rounded-full animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-64 h-64 border border-cyan-400/30 rounded-full animate-pulse delay-500"></div>

        {/* 수직 라인들 */}
        <div className="absolute left-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent"></div>
        <div className="absolute right-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"></div>
      </div>

      {/* 상단 실험실 헤더 */}
      <div className="relative z-10 bg-slate-800/80 backdrop-blur-sm border-b border-emerald-400/30 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></div>
            <h1 className="text-emerald-400 text-xl font-mono tracking-wider">
              FUSION LABORATORY
            </h1>
            <div className="text-emerald-300/60 text-sm font-mono">
              STATUS: OPERATIONAL
            </div>
          </div>
          <div className="flex items-center space-x-2 text-emerald-300/60 text-sm font-mono">
            <span>SECURITY LEVEL: CLASSIFIED</span>
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-12 gap-4 p-4 flex-1 min-h-0">
        {/* 좌측: 인벤토리 */}
        <div className="col-span-12 md:col-span-3">
          <FusionInventoryPanel onSetTest={setTestAnimals} />
        </div>

        {/* 중앙: 3D 융합 씬 */}
        <div className="col-span-12 md:col-span-6 relative h-full">
          {/* 실험실 컨테이너 */}
          <div className="relative h-full bg-slate-800/60 backdrop-blur-sm rounded-xl border border-emerald-400/40 overflow-hidden">
            {/* 컨테이너 상단 패널 */}
            <div className="absolute top-0 left-0 right-0 bg-slate-900/80 border-b border-emerald-400/30 p-3 z-20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  <span className="text-emerald-400 text-sm font-mono">
                    FUSION CHAMBER
                  </span>
                </div>
              </div>
            </div>

            <FusionAnimation
              selectedAnimals={selectedAnimals}
              isFusing={isFusing}
              fusionResult={fusionResult}
              onStartFusion={handleStartFusion}
              hideControlButton
              onAnimationStageChange={handleAnimationStageChange}
            />
          </div>
        </div>

        {/* 우측: 믹서/컨트롤 */}
        <div className="col-span-12 md:col-span-3">
          <FusionControlPanel
            selectedAnimals={selectedAnimals}
            isFusing={isFusing}
            onStartFusion={handleStartFusion}
            onGoHome={() => navigate("/")}
          />
        </div>
      </div>

      {/* 하단 진행 바 */}
      <div className="relative z-10 px-4 pb-4 flex-shrink-0">
        <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl border border-emerald-400/40 p-3">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-emerald-400 text-sm font-mono">
              EXPERIMENT PROGRESS
            </span>
          </div>
          <FusionProgressBar isFusing={isFusing} hasResult={!!fusionResult} />
        </div>
      </div>
    </div>
  );
>>>>>>> fe-dev:frontend/src/pages/Fusion.tsx
}
