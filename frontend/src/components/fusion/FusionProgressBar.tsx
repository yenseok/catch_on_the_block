interface FusionProgressBarProps {
  isFusing: boolean;
  hasResult: boolean;
}

export const FusionProgressBar = ({
  isFusing,
  hasResult,
}: FusionProgressBarProps) => {
  const getStatusText = () => {
    if (hasResult) return "EXPERIMENT COMPLETE";
    if (isFusing) return "FUSION IN PROGRESS";
    return "SYSTEM STANDBY";
  };

  const getStatusColor = () => {
    if (hasResult) return "text-emerald-400";
    if (isFusing) return "text-yellow-400";
    return "text-slate-400";
  };

  const getProgressWidth = () => {
    if (hasResult) return "w-full";
    if (isFusing) return "w-2/3";
    return "w-0";
  };

  const getProgressColor = () => {
    if (hasResult) return "bg-emerald-400";
    if (isFusing) return "bg-yellow-400";
    return "bg-slate-500";
  };

  return (
    <div className="space-y-4">
      {/* 상태 정보 패널 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            hasResult ? 'bg-emerald-400' :
            isFusing ? 'bg-yellow-400 animate-pulse' :
            'bg-slate-500'
          }`}></div>
          <div className={`text-sm font-mono ${getStatusColor()}`}>
            {getStatusText()}
          </div>
        </div>
        <div className="text-xs font-mono text-slate-400">
          {hasResult ? "100%" : isFusing ? "67%" : "0%"}
        </div>
      </div>

      {/* 진행 바 */}
      <div className="space-y-2">
        <div className="w-full h-3 bg-slate-700/60 rounded-full overflow-hidden border border-slate-600/40">
          <div
            className={`h-full transition-all duration-500 ${getProgressWidth()} ${getProgressColor()} relative`}
          >
            {/* 진행 바 내부 효과 */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
            {isFusing && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
            )}
          </div>
        </div>

        {/* 단계 표시 */}
        <div className="flex justify-between text-xs font-mono">
          <div className={`flex items-center space-x-1 ${
            true ? 'text-emerald-400' : 'text-slate-500'
          }`}>
            <div className="w-1 h-1 bg-emerald-400 rounded-full"></div>
            <span>INITIALIZE</span>
          </div>
          <div className={`flex items-center space-x-1 ${
            isFusing || hasResult ? 'text-emerald-400' : 'text-slate-500'
          }`}>
            <div className={`w-1 h-1 rounded-full ${
              isFusing || hasResult ? 'bg-emerald-400' : 'bg-slate-500'
            }`}></div>
            <span>PROCESS</span>
          </div>
          <div className={`flex items-center space-x-1 ${
            hasResult ? 'text-emerald-400' : 'text-slate-500'
          }`}>
            <div className={`w-1 h-1 rounded-full ${
              hasResult ? 'bg-emerald-400' : 'bg-slate-500'
            }`}></div>
            <span>COMPLETE</span>
          </div>
        </div>
      </div>

      {/* 시스템 메시지 */}
      <div className="p-2 rounded border border-slate-600/40 bg-slate-900/40">
        <div className="text-slate-400 text-xs font-mono">
          {hasResult && "◉ Fusion protocol executed successfully"}
          {isFusing && "◉ Molecular recombination in progress..."}
          {!isFusing && !hasResult && "◉ Awaiting specimen insertion"}
        </div>
      </div>
    </div>
  );
};
