import { useAnimalStore } from "../../stores/animalStore";

interface FusionInventoryPanelProps {
  onSetTest: () => void;
}

export const FusionInventoryPanel = ({
  onSetTest,
}: FusionInventoryPanelProps) => {
  const { selectedAnimals, clearSelectedAnimals } = useAnimalStore();

  return (
    <div className="h-full rounded-xl border border-emerald-400/40 bg-slate-800/60 backdrop-blur-sm p-4 shadow-lg shadow-emerald-400/10">
      {/* 상단 패널 헤더 */}
      <div className="bg-slate-900/80 border border-emerald-400/30 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <h2 className="text-emerald-400 text-lg font-mono tracking-wider">
              SPECIMAN INVENTORY
            </h2>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onSetTest}
            className="px-3 py-1 text-xs font-mono rounded border border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20 transition-colors"
          >
            LOAD TEST DATA
          </button>
          <button
            onClick={clearSelectedAnimals}
            className="px-3 py-1 text-xs font-mono rounded border border-slate-400/60 bg-slate-400/10 text-slate-300 hover:bg-slate-400/20 transition-colors"
          >
            CLEAR CACHE
          </button>
        </div>
      </div>

      {/* 선택된 표본 목록 */}
      <div className="space-y-2">
        {selectedAnimals.length === 0 && (
          <div className="text-center py-8">
            <div className="text-emerald-300/60 text-sm font-mono">
              NO SPECIMENS LOADED
            </div>
            <div className="text-emerald-300/40 text-xs font-mono mt-1">
              STORAGE EMPTY
            </div>
          </div>
        )}
        {selectedAnimals.map((animal, idx) => (
          <div
            key={animal.id}
            className="flex items-center gap-3 p-3 rounded border border-emerald-400/30 bg-slate-900/60 hover:bg-slate-900/80 transition-colors"
          >
            <div className="w-12 h-12 rounded border border-emerald-400/40 bg-slate-800/60 flex items-center justify-center">
              <div className="text-emerald-400 text-xs font-mono">3D</div>
            </div>
            <div className="flex-1">
              <div className="text-emerald-400 font-mono text-sm">
                {animal.name.toUpperCase()}
              </div>
              <div className="text-emerald-300/60 text-xs font-mono">
                SPECIMEN ID: {animal.id}
              </div>
              <div className="text-cyan-400/60 text-xs font-mono">
                SLOT: {idx + 1}/2
              </div>
            </div>
            <div className="flex flex-col items-end space-y-1">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <div className="text-emerald-300/60 text-xs font-mono">
                ACTIVE
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 rounded border border-cyan-400/30 bg-cyan-400/5">
        <div className="text-cyan-400 text-xs font-mono">SYSTEM NOTE:</div>
        <div className="text-cyan-300/80 text-xs font-mono mt-1">
          Load 2 specimens to enable fusion protocol
        </div>
      </div>
    </div>
  );
};
