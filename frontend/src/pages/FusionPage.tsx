import { useNavigate } from "react-router-dom";
import { useAnimalStore } from "../stores/animalStore";
import { useState } from "react";
import { fusionApi } from "../api/fusionApi";
import type { FusionResult } from "../types/animal";
import { FusionAnimation } from "../components/fusion/FusionAnimation";

export default function FusionPage() {
  const navigate = useNavigate();
  const { selectedAnimals, setTestAnimals } = useAnimalStore();
  const [isFusing, setIsFusing] = useState(false);
  const [fusionResult, setFusionResult] = useState<FusionResult | null>(null);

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
          imagePath: "/assets/BabyElephant.glb",
          isNft: false
        };
        setFusionResult(mockResult);
        setIsFusing(false);
      }, 2000);
    }
  };

  // 선택된 동물이 2마리가 아닌 경우
  if (selectedAnimals.length !== 2) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <h1 className="text-2xl font-bold mb-4">동물 조합</h1>
        <p className="text-gray-600 mb-6">동물을 2마리 선택해주세요.</p>
        <div className="flex gap-4">
          <button
            onClick={() => navigate("/inventory")}
            className="px-6 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            인벤토리로 돌아가기
          </button>
          <button
            onClick={setTestAnimals}
            className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            테스트 동물 설정
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-purple-50">
      <FusionAnimation
        selectedAnimals={selectedAnimals}
        isFusing={isFusing}
        fusionResult={fusionResult}
        onStartFusion={handleStartFusion}
      />
    </div>
  );
}
