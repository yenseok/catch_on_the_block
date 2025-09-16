import { useAnimalStore } from "../../stores/animalStore";

interface FusionInventoryPanelProps {
  onSetTest: () => void;
}

export const FusionInventoryPanel = ({
  onSetTest,
}: FusionInventoryPanelProps) => {
  const { selectedAnimals, clearSelectedAnimals } = useAnimalStore();

  return (
    <div className="h-full rounded-xl border border-black/10 bg-white/70 backdrop-blur p-4 shadow">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">수집 인벤토리</h2>
        <div className="flex gap-2">
          <button
            onClick={onSetTest}
            className="px-3 py-1 text-sm rounded bg-blue-500 text-white hover:bg-blue-600"
          >
            테스트 동물
          </button>
          <button
            onClick={clearSelectedAnimals}
            className="px-3 py-1 text-sm rounded bg-gray-200 hover:bg-gray-300"
          >
            비우기
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {selectedAnimals.length === 0 && (
          <div className="text-sm text-gray-600">선택된 동물이 없습니다.</div>
        )}
        {selectedAnimals.map((animal) => (
          <div
            key={animal.id}
            className="flex items-center gap-3 p-2 rounded border border-gray-200 bg-white"
          >
            <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-xs text-gray-500">
              GLB
            </div>
            <div className="flex-1">
              <div className="font-medium">{animal.name}</div>
              <div className="text-xs text-gray-500">ID: {animal.id}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 text-xs text-gray-500">
        동물 2마리를 선택하면 중앙의 융합 챔버에서 조합할 수 있어요.
      </div>
    </div>
  );
};
