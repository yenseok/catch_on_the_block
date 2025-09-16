import { type Animal } from "../../types/animal";
import { useMemo } from "react";

interface FusionMixerPanelProps {
  selectedAnimals: Animal[];
  isFusing: boolean;
  onStartFusion: () => void;
  onGoHome: () => void;
}

export const FusionMixerPanel = ({
  selectedAnimals,
  isFusing,
  onStartFusion,
  onGoHome,
}: FusionMixerPanelProps) => {
  const canFuse = useMemo(
    () => selectedAnimals.length === 2 && !isFusing,
    [selectedAnimals, isFusing]
  );

  return (
    <div className="h-full rounded-xl border border-black/10 bg-white/70 backdrop-blur p-4 shadow flex flex-col">
      <h2 className="text-lg font-bold mb-3">조합 컨트롤</h2>

      <div className="grid grid-cols-2 gap-2 mb-4">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="p-3 rounded border border-gray-200 bg-white min-h-16"
          >
            {selectedAnimals[idx] ? (
              <div>
                <div className="text-sm text-gray-500">슬롯 {idx + 1}</div>
                <div className="font-medium">{selectedAnimals[idx].name}</div>
              </div>
            ) : (
              <div className="text-gray-400">비어 있음</div>
            )}
          </div>
        ))}
      </div>

      <div className="text-sm text-gray-600 mb-4">
        두 동물이 챔버에 투입되면 강력한 융합 반응이 일어납니다.
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <button
          onClick={onStartFusion}
          disabled={!canFuse}
          className={`w-full px-4 py-2 rounded text-white font-semibold transition ${
            canFuse
              ? "bg-purple-600 hover:bg-purple-700"
              : "bg-gray-300 cursor-not-allowed"
          }`}
        >
          {isFusing ? "조합 중..." : "조합 시작"}
        </button>
        <button
          onClick={onGoHome}
          className="w-full px-4 py-2 rounded border border-gray-300 bg-white hover:bg-gray-50"
        >
          홈으로
        </button>
      </div>
    </div>
  );
};
