// src/components/fusion/FusionResultModal.tsx
import { useEffect, useCallback, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useFusionStore } from "../../stores/fusionStore";
import { GLBViewer } from "../../utils/GLBViewer";

export default function FusionResultModal() {
  const { resultPayload, closeResultModal, saveResult, jobId } = useFusionStore();
  const [pollingStatus, setPollingStatus] = useState<'idle' | 'polling' | 'success' | 'failed'>('idle');
  const [statusData, setStatusData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // [FUSION-INTEGRATION-3-START]
  // Status polling function
  const pollFusionStatus = useCallback(async () => {
    if (!jobId) return;

    try {
      // Create new abort controller for this request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      const response = await fetch(`/api/inventory/fusion/status/${jobId}`, {
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error(`Status API failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      setStatusData(data);

      console.log('Fusion status:', data);

      if (data.status === 'success') {
        setPollingStatus('success');
        // Stop polling
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
        setRetryCount(0);
      } else if (data.status === 'failed' || data.status === 'error') {
        setPollingStatus('failed');
        setErrorMessage(data.errorMessage || 'Fusion processing failed');
        // Stop polling
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      } else {
        // Still processing, continue polling
        setPollingStatus('polling');
      }

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('Polling request aborted');
        return;
      }
      console.error('Status polling failed:', error);
      setRetryCount(prev => prev + 1);
      if (retryCount >= 3) {
        setPollingStatus('failed');
        setErrorMessage(error instanceof Error ? error.message : 'Status polling failed');
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      }
    }
  }, [jobId, retryCount]);

  // Start polling when modal opens and jobId is available
  useEffect(() => {
    if (jobId && pollingStatus === 'idle') {
      setPollingStatus('polling');
      setRetryCount(0);
      setErrorMessage(null);

      // Initial poll
      pollFusionStatus();

      // Set up polling interval (3 seconds)
      pollingIntervalRef.current = setInterval(pollFusionStatus, 3000);
    }

    return () => {
      // Comprehensive cleanup on unmount
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      // Force garbage collection hint if available
      if (window.gc && typeof window.gc === 'function') {
        try {
          window.gc();
        } catch (e) {
          // Ignore gc errors
        }
      }
    };
  }, [jobId, pollFusionStatus, pollingStatus]);

  // Retry polling
  const handleRetry = useCallback(() => {
    setPollingStatus('idle');
    setRetryCount(0);
    setErrorMessage(null);
  }, []);

  // [FUSION-INTEGRATION-4-START]
  // Download FBX function
  const downloadFBX = useCallback(async () => {
    if (!jobId) {
      setDownloadError('No jobId available for download');
      return;
    }

    setIsDownloading(true);
    setDownloadError(null);

    try {
      const response = await fetch(`/api/inventory/fusion/download/${jobId}`, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`);
      }

      const blob = await response.blob();

      // Create object URL and trigger download with enhanced cleanup
      const objectUrl = URL.createObjectURL(blob);

      try {
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `fusion_result_${jobId.substring(0, 8)}.fbx`;
        link.style.display = 'none'; // Ensure invisible

        document.body.appendChild(link);
        link.click();

        // Small delay to ensure download starts before cleanup
        setTimeout(() => {
          try {
            if (document.body.contains(link)) {
              document.body.removeChild(link);
            }
          } catch (e) {
            // Ignore removal errors
          }
        }, 100);

        console.log('FBX download initiated successfully');

        // Clear any previous download errors on success
        setDownloadError(null);

      } finally {
        // Always revoke object URL to prevent memory leaks
        // Use setTimeout to ensure download has started
        setTimeout(() => {
          try {
            URL.revokeObjectURL(objectUrl);
          } catch (e) {
            console.warn('Error revoking object URL:', e);
          }
        }, 1000);
      }

    } catch (error) {
      console.error('FBX download failed:', error);
      const errorMsg = error instanceof Error ? error.message : 'Download failed';
      setDownloadError(errorMsg);
    } finally {
      setIsDownloading(false);
    }
  }, [jobId]);
  // [FUSION-INTEGRATION-4-END]

  // [FUSION-INTEGRATION-3-END]

  // [FUSION-INTEGRATION-5-START]
  // Enhanced close handler with comprehensive cleanup
  const handleClose = useCallback(() => {
    // Cleanup polling intervals
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    // Abort any pending network requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    // Reset all local states to prevent stale data
    setPollingStatus('idle');
    setStatusData(null);
    setErrorMessage(null);
    setRetryCount(0);
    setIsDownloading(false);
    setDownloadError(null);

    closeResultModal();
  }, [closeResultModal]);

  // ESC로 닫기
  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") handleClose();
  }, [handleClose]);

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
      <div className="absolute inset-0 bg-black/60" onClick={handleClose} />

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
            onClick={handleClose}
            className="px-2 py-1 rounded border border-slate-600 text-slate-300 hover:bg-slate-800 text-xs"
            aria-label="Close"
          >
            닫기
          </button>
        </div>

        {/* Status indicator */}
        <div className="mb-4 p-3 rounded-lg border border-emerald-400/30 bg-slate-800/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-emerald-400 font-mono text-sm">Processing Status</span>
            <div className={`flex items-center space-x-2`}>
              <div className={`w-2 h-2 rounded-full ${
                pollingStatus === 'polling' ? 'bg-yellow-400 animate-pulse' :
                pollingStatus === 'success' ? 'bg-emerald-400' :
                pollingStatus === 'failed' ? 'bg-red-400' : 'bg-gray-500'
              }`}></div>
              <span className="text-emerald-300/70 text-xs font-mono">
                {pollingStatus === 'polling' ? 'PROCESSING...' :
                 pollingStatus === 'success' ? 'COMPLETED' :
                 pollingStatus === 'failed' ? 'FAILED' : 'IDLE'}
              </span>
            </div>
          </div>
          {errorMessage && (
            <div className="text-red-300 text-xs font-mono mb-2">
              Processing Error: {errorMessage}
            </div>
          )}
          {downloadError && (
            <div className="text-red-300 text-xs font-mono mb-2">
              Download Error: {downloadError}
            </div>
          )}
          {pollingStatus === 'failed' && (
            <button
              onClick={handleRetry}
              className="px-2 py-1 text-xs font-mono rounded border border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20"
            >
              RETRY
            </button>
          )}
        </div>

        {/* Preview 영역: API 결과 우선, 없으면 기존 이미지 */}
        <div className="aspect-video bg-slate-800/80 rounded-lg overflow-hidden mb-4 flex items-center justify-center">
          {statusData?.result ? (
            <GLBViewer glbUrl={statusData.result} width="100%" height="100%" />
          ) : statusData?.glb1Base64 ? (
            <GLBViewer glbUrl={`data:model/gltf-binary;base64,${statusData.glb1Base64}`} width="100%" height="100%" />
          ) : resultPayload?.resultGlbUrl ? (
            <GLBViewer glbUrl={resultPayload.resultGlbUrl} width="100%" height="100%" />
          ) : resultPayload?.previewImageUrl ? (
            <img
              src={resultPayload.previewImageUrl}
              alt="fusion preview"
              className="w-full h-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="text-emerald-300/70 text-sm font-mono">No preview available</div>
          )}
        </div>

        {/* Meta 표시(선택) - API 데이터 포함 */}
        {(resultPayload?.meta || statusData) && (
          <div className="mb-4 text-xs text-emerald-300/70 font-mono break-words grid grid-cols-2 gap-x-6 gap-y-1">
            {resultPayload?.meta && Object.entries(resultPayload.meta).map(([k, v]) => (
              <div key={k}><span className="text-emerald-400">{k}</span>: {String(v)}</div>
            ))}
            {statusData && (
              <>
                <div><span className="text-emerald-400">status</span>: {statusData.status}</div>
                {jobId && <div><span className="text-emerald-400">jobId</span>: {jobId.substring(0, 12)}...</div>}
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2">
          <button
            onClick={handleClose}
            className="px-3 py-2 text-sm font-mono rounded border border-slate-600 text-slate-200 hover:bg-slate-800"
          >
            닫기
          </button>
          <button
            onClick={downloadFBX}
            disabled={pollingStatus !== 'success' || isDownloading}
            className={`px-3 py-2 text-sm font-mono rounded border transition-colors ${
              pollingStatus === 'success' && !isDownloading
                ? 'border-emerald-400 text-emerald-300 hover:bg-emerald-400/10'
                : 'border-gray-500 text-gray-500 cursor-not-allowed'
            }`}
            style={{ pointerEvents: isDownloading ? 'none' : 'auto' }}
          >
            {isDownloading ? 'DOWNLOADING...' : 'DOWNLOAD FBX'}
          </button>
          {/* Clear download error button */}
          {downloadError && (
            <button
              onClick={() => setDownloadError(null)}
              className="px-2 py-1 text-xs font-mono rounded border border-red-400/60 bg-red-400/10 text-red-400 hover:bg-red-400/20"
            >
              CLEAR ERROR
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
  // [FUSION-INTEGRATION-5-END]
}
