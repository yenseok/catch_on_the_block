import { type Animal } from "../../types/animal";
import { useMemo } from "react";

interface FusionControlPanelProps {
  selectedAnimals: Animal[];
  isFusing: boolean;
  onStartFusion: () => void;
  onGoHome: () => void;
}

export const FusionControlPanel = ({
  selectedAnimals,
  isFusing,
  onStartFusion,
  onGoHome,
}: FusionControlPanelProps) => {
  const canFuse = useMemo(
    () => selectedAnimals.length === 2 && !isFusing,
    [selectedAnimals, isFusing]
  );

  return (
    <div className="h-full rounded-xl border border-emerald-400/40 bg-slate-800/60 backdrop-blur-sm p-4 shadow-lg shadow-emerald-400/10 flex flex-col">
      {/* 상단 제어 패널 헤더 */}
      <div className="bg-slate-900/80 border border-emerald-400/30 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <h2 className="text-emerald-400 text-lg font-mono tracking-wider">
              FUSION CONTROL
            </h2>
          </div>
          <div className="text-emerald-300/60 text-xs font-mono">
            PROTOCOL V2.1
          </div>
        </div>
      </div>

      {/* 융합 슬롯 상태 */}
      <div className="mb-4">
        <div className="text-emerald-400 text-sm font-mono mb-2 flex items-center space-x-2">
          <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full"></div>
          <span>FUSION SLOTS STATUS</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className={`p-3 rounded border min-h-16 transition-colors ${
                selectedAnimals[idx]
                  ? "border-emerald-400/60 bg-emerald-400/10"
                  : "border-slate-500/40 bg-slate-900/40"
              }`}
            >
              {selectedAnimals[idx] ? (
                <div>
                  <div className="text-emerald-300/80 text-xs font-mono">
                    SLOT {idx + 1} - LOADED
                  </div>
                  <div className="text-emerald-400 font-mono text-sm mt-1">
                    {selectedAnimals[idx].name.toUpperCase()}
                  </div>
                  <div className="flex items-center space-x-1 mt-1">
                    <div className="w-1 h-1 bg-emerald-400 rounded-full animate-pulse"></div>
                    <div className="text-emerald-300/60 text-xs font-mono">
                      READY
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-slate-400/60 text-xs font-mono">
                    SLOT {idx + 1} - EMPTY
                  </div>
                  <div className="text-slate-400/40 text-xs font-mono mt-1">
                    AWAITING SPECIMEN
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 시스템 상태 알림 */}
      <div className="p-3 rounded border border-yellow-400/30 bg-yellow-400/5 mb-4">
        <div className="text-yellow-400 text-xs font-mono">
          PROTOCOL WARNING:
        </div>
        <div className="text-yellow-300/80 text-xs font-mono mt-1">
          Fusion reaction will cause irreversible specimen transformation
        </div>
      </div>

      {/* 제어 버튼들 */}
      <div className="mt-auto flex flex-col gap-3">
        <button
          onClick={onStartFusion}
          disabled={!canFuse}
          className={`w-full px-4 py-3 rounded border font-mono text-sm transition-all duration-200 ${
            canFuse
              ? "border-emerald-400/80 bg-emerald-400/20 text-emerald-400 hover:bg-emerald-400/30 hover:shadow-lg hover:shadow-emerald-400/20"
              : "border-slate-500/40 bg-slate-600/20 text-slate-400 cursor-not-allowed"
          }`}
        >
          <div className="flex items-center justify-center space-x-2">
            {isFusing && (
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            )}
            <span>
              {isFusing ? "FUSION IN PROGRESS..." : "INITIATE FUSION"}
            </span>
          </div>
        </button>

        <button
          onClick={onGoHome}
          className="w-full px-4 py-2 rounded border border-slate-400/60 bg-slate-600/20 text-slate-300 hover:bg-slate-600/40 font-mono text-sm transition-colors"
        >
          RETURN TO HOME
        </button>

        {/* 시스템 상태 표시 */}
        <div className="flex items-center justify-between text-xs font-mono mt-2">
          <div className="flex items-center space-x-2">
            <div
              className={`w-2 h-2 rounded-full ${
                canFuse ? "bg-emerald-400" : "bg-slate-500"
              }`}
            ></div>
            <span className={canFuse ? "text-emerald-400" : "text-slate-400"}>
              {canFuse ? "SYSTEM READY" : "SYSTEM STANDBY"}
            </span>
          </div>
          <div className="text-slate-400">
            {selectedAnimals.length}/2 LOADED
          </div>
        </div>
      </div>
    </div>
  );
};
