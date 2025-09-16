interface FusionProgressBarProps {
  isFusing: boolean;
  hasResult: boolean;
}

export const FusionProgressBar = ({
  isFusing,
  hasResult,
}: FusionProgressBarProps) => {
  return (
    <div className="rounded-xl border border-black/10 bg-white/70 backdrop-blur p-3 shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-semibold">연구 진행 상황</div>
        <div className="text-xs text-gray-500">
          {hasResult ? "완료" : isFusing ? "진행 중" : "대기"}
        </div>
      </div>
      <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            hasResult
              ? "w-full bg-green-500"
              : isFusing
              ? "w-2/3 bg-purple-500"
              : "w-1/6 bg-gray-400"
          }`}
        />
      </div>
    </div>
  );
};
