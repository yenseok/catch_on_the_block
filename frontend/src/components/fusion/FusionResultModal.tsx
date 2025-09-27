// src/components/fusion/FusionResultModal.tsx
import { useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useFusionStore } from "../../stores/fusionStore";
import { GLBViewer } from "../../utils/GLBViewer";

export default function FusionResultModal() {
  const { resultPayload, closeResultModal, saveResult } = useFusionStore();

  // ESC로 닫기
  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") closeResultModal();
  }, [closeResultModal]);

  useEffect(() => {
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center"
      role="dialog" aria-modal="true"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={closeResultModal} />

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="relative w-[min(92vw,880px)] rounded-2xl bg-slate-900 border border-emerald-400/30 p-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-emerald-400 font-mono tracking-wide">Fusion Result</h3>
          <button
            onClick={closeResultModal}
            className="px-2 py-1 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 text-xs"
            aria-label="Close"
          >
            닫기
          </button>
        </div>

        {/* Preview 영역: GLB 우선, 없으면 이미지 */}
        <div className="aspect-video bg-slate-800/80 rounded-lg overflow-hidden mb-4 flex items-center justify-center">
          {resultPayload?.resultGlbUrl ? (
            <GLBViewer glbUrl={resultPayload.resultGlbUrl} width="100%" height="100%" />
          ) : resultPayload?.previewImageUrl ? (
            <img
              src={resultPayload.previewImageUrl}
              alt="fusion preview"
              className="w-full h-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="text-emerald-300/70 text-sm font-mono">No preview</div>
          )}
        </div>

        {/* Meta 표시(선택) */}
        {resultPayload?.meta && (
          <div className="mb-4 text-xs text-emerald-300/70 font-mono break-words grid grid-cols-2 gap-x-6 gap-y-1">
            {Object.entries(resultPayload.meta).map(([k, v]) => (
              <div key={k}><span className="text-emerald-400">{k}</span>: {String(v)}</div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2">
          <button
            onClick={closeResultModal}
            className="px-3 py-2 text-sm font-mono rounded border border-slate-600 text-slate-200 hover:bg-slate-800"
          >
            닫기
          </button>
          <button
            onClick={saveResult}
            className="px-3 py-2 text-sm font-mono rounded border border-emerald-400 text-emerald-300 hover:bg-emerald-400/10"
          >
            저장하기
          </button>
        </div>
      </motion.div>
    </div>
  );
}
