import { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useFusionStore, type SlotId } from "../../stores/fusionStore";
import { fusionApi } from "../../api/fusionApi";
import { GLBViewer } from "../../utils/GLBViewer";

// Derive specimen type from the store without referencing a value
type StoreState = ReturnType<typeof useFusionStore.getState>;
type StoreSpecimen = StoreState['specimens'][SlotId];
type ExtendedSpecimen = StoreSpecimen & { imageUrl?: string };

// [FUSION-INTEGRATION-1-START] (module scope helpers)
// In-memory bucket to keep original image Files by slot (session only)
const __imageFileBucket = new Map<SlotId, File>();

// LocalStorage keys for persisting selected images as DataURL (for preview/restoration)
const LS_KEY_LEFT = 'fusion_image_left';
const LS_KEY_RIGHT = 'fusion_image_right';
const getLsKeyBySlot = (slot: SlotId) => (slot === 'left' ? LS_KEY_LEFT : LS_KEY_RIGHT);

// SessionStorage keys to ensure both panels explicitly confirmed in *current session*
const SS_KEY_LEFT_CONF = 'fusion_confirm_left';
const SS_KEY_RIGHT_CONF = 'fusion_confirm_right';
const getSsKeyBySlot = (slot: SlotId) => (slot === 'left' ? SS_KEY_LEFT_CONF : SS_KEY_RIGHT_CONF);

const readFileAsDataURL = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

// Convert DataURL back to File (reconstruct when reloading from localStorage)
const dataURLToFile = async (dataUrl: string, filename: string): Promise<File> => {
  // Use fetch to get a Blob from the data URL (works for data: and http(s):)
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/jpeg' });
};
// [FUSION-INTEGRATION-1-END]

interface FusionInventoryPanelProps {
  slotId: SlotId;
}

export const FusionInventoryPanel = ({ slotId }: FusionInventoryPanelProps) => {
  const { specimens, uploadMock, clearSpecimen, setJobId, setFusionStatus, jobId, fusionStatus } = useFusionStore();
  const specimen = specimens[slotId] as ExtendedSpecimen;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // [FUSION-INTEGRATION-1-START] (component state)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isSubmittingPair, setIsSubmittingPair] = useState(false);
  // 🔹 UI ack for last submission (ephemeral banner)
  const [submitAck, setSubmitAck] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<number | null>(null);
  const [isSavingLocal, setIsSavingLocal] = useState(false);
  const [lastJobId, setLastJobId] = useState<string | null>(null);

  // Status API response type (local)
  interface FusionStatusResponse {
    status: "PENDING" | "PROCESSING" | "WAITING_FOR_KEYPOINTS" | "PROCESSING_FUSION" | "COMPLETED" | "FAILED";
    glb1Base64?: string;
    glb2Base64?: string;
    result?: string;
    updatedAt?: string;
  }

  // [FUSION-INTEGRATION-2] Poll fusion status when jobId is set
  useEffect(() => {
    const activeJobId = jobId || lastJobId;
    if (!activeJobId) return;

    let intervalId: number | null = null;

    const poll = async () => {
      try {
        const res = (await fusionApi.getFusionStatus(activeJobId)) as FusionStatusResponse;
        if (res && res.status) {
          setFusionStatus(res.status);
        }
      } catch {
        // ignore transient errors
      }
    };

    // do an immediate fetch, then poll
    poll();
    intervalId = window.setInterval(poll, 3000);

    return () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [jobId, lastJobId, setFusionStatus]);

  const otherSlotId: SlotId = slotId === 'left' ? 'right' : 'left';

  // Enable "3D 생성하기" as long as THIS panel has an image (selected earlier or restored)
  const hasThisImage =
    __imageFileBucket.has(slotId) || !!localStorage.getItem(getLsKeyBySlot(slotId));

  const canCreate3D = hasThisImage && !isSubmittingPair && !isUploading && !isSavingLocal;
  // Server submission gating must rely solely on what is actually saved locally
  const bothImagesSavedLocally =
    !!localStorage.getItem(LS_KEY_LEFT) && !!localStorage.getItem(LS_KEY_RIGHT);

  // Both panels must be explicitly confirmed in *this session* (prevents auto-submit from stale localStorage)
  const bothConfirmedThisSession =
    !!sessionStorage.getItem(SS_KEY_LEFT_CONF) && !!sessionStorage.getItem(SS_KEY_RIGHT_CONF);

  // Derive button UI from local flags + server job status so both panels reflect the same state
  const getCreate3DUi = () => {
    // Local precedence during user action
    if (isUploading) return { text: 'UPLOADING...', disabled: true };
    if (isSavingLocal) return { text: 'SAVING...', disabled: true };
    if (isSubmittingPair) return { text: 'SUBMITTING...', disabled: true };

    // If this slot has been saved locally but job not submitted yet
    const thisSlotSavedLocally = !!localStorage.getItem(getLsKeyBySlot(slotId));
    const thisSlotConfirmedThisSession = !!sessionStorage.getItem(getSsKeyBySlot(slotId));
    if (
      thisSlotConfirmedThisSession &&
      thisSlotSavedLocally &&
      (!bothImagesSavedLocally || !bothConfirmedThisSession) &&
      !fusionStatus
    ) {
      return { text: '저장됨 (LOCAL)', disabled: true };
    }

    // Global server-driven status (shared across panels)
    switch (fusionStatus) {
      case 'PENDING':
        return { text: '전송 완료', disabled: true };
      case 'PROCESSING':
        return { text: '처리중...', disabled: true };
      case 'WAITING_FOR_KEYPOINTS':
        return { text: '키포인트 대기중', disabled: true };
      case 'PROCESSING_FUSION':
      case 'RUNNING':
        return { text: '합성중...', disabled: true };
      case 'COMPLETED':
        return { text: '완료됨', disabled: true };
      case 'FAILED':
        return { text: canCreate3D ? '재시도' : '실패', disabled: !canCreate3D };
      default:
        break;
    }

    // Default (no job yet)
    return { text: canCreate3D ? '3D 생성하기' : '3D 생성하기', disabled: !canCreate3D };
  };
  const { text: create3DText, disabled: create3DDisabled } = getCreate3DUi();
  // [FUSION-INTEGRATION-1-END]

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isValidFile = (file: File): boolean => {
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    const isGLB = name.endsWith('.glb') || type === 'model/gltf-binary' || type === 'model/gltf+binary';
    const isJPG = name.endsWith('.jpg') || name.endsWith('.jpeg') || type === 'image/jpeg';
    const isPNG = name.endsWith('.png') || type === 'image/png';
    return isGLB || isJPG || isPNG;
  };

  const isImageMime = (mime: string) => mime.startsWith('image/');
  const isGLBMime = (mime: string) => mime === 'model/gltf-binary' || mime === 'model/gltf+binary';

  // [FUSION-INTEGRATION-1-START]
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || isUploading) return;

    const file = files[0];
    if (!file || !isValidFile(file)) {
      setUploadError(`Invalid file type: ${file?.name}`);
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const mime = (file.type || '').toLowerCase();
      const isImage = mime.startsWith('image/') ||
        file.name.toLowerCase().endsWith('.jpg') ||
        file.name.toLowerCase().endsWith('.jpeg') ||
        file.name.toLowerCase().endsWith('.png');

      if (isImage) {
        // 1) Keep original File in memory (session)
        __imageFileBucket.set(slotId, file);

        // 2) Persist to localStorage as DataURL (for preview/restore)
        try {
          const dataUrl = await readFileAsDataURL(file);
          localStorage.setItem(getLsKeyBySlot(slotId), dataUrl);
          setImagePreviewUrl(dataUrl);
        } catch (e) {
          console.warn('Failed to persist image to localStorage:', e);
        }

        // 3) Mark UI status as READY using existing store action
        //    We still call uploadMock for status/filename purposes only.
        //    GLBViewer branch is bypassed by preferring imagePreviewUrl in render.
        uploadMock(slotId, file);
      } else {
        // Treat as GLB (legacy path)
        uploadMock(slotId, file);
        setImagePreviewUrl(null);
        // also clear any persisted image for this slot (to avoid confusion)
        localStorage.removeItem(getLsKeyBySlot(slotId));
        __imageFileBucket.delete(slotId);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }

    // Reset input value
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Trigger local save for this slot; if both exist locally, send pair to server
  const handleCreate3D = async () => {
    setUploadError(null);
    setIsSavingLocal(true);      // show & keep SAVING... upon click
    setIsSubmittingPair(false);  // not submitting yet

    try {
      // 1) Ensure current slot's image is persisted to localStorage
      if (!localStorage.getItem(getLsKeyBySlot(slotId))) {
        const file = __imageFileBucket.get(slotId);
        if (!file) {
          throw new Error('현재 패널에 선택된 이미지가 없습니다.');
        }
        const dataUrl = await readFileAsDataURL(file);
        localStorage.setItem(getLsKeyBySlot(slotId), dataUrl);
        setImagePreviewUrl(dataUrl);
        // Mark this slot as confirmed in the current session (explicit user action on this button)
        sessionStorage.setItem(getSsKeyBySlot(slotId), '1');
      } else {
        // If already present, still set session confirmation
        sessionStorage.setItem(getSsKeyBySlot(slotId), '1');
      }

      // 2) Read locally-saved images (single source of truth for pairing)
      const leftDataUrl = localStorage.getItem(LS_KEY_LEFT);
      const rightDataUrl = localStorage.getItem(LS_KEY_RIGHT);

      // 3) If both images are saved locally *and* both panels were confirmed this session, submit to server;
      //    otherwise just acknowledge local save (prevents stale localStorage from auto-submitting).
      const leftSaved = !!leftDataUrl;
      const rightSaved = !!rightDataUrl;
      const leftConfirmed = !!sessionStorage.getItem(SS_KEY_LEFT_CONF);
      const rightConfirmed = !!sessionStorage.getItem(SS_KEY_RIGHT_CONF);

      if (leftSaved && rightSaved && leftConfirmed && rightConfirmed) {
        // Switch label to SUBMITTING...
        setIsSubmittingPair(true);
        setIsSavingLocal(false);

        const leftName = __imageFileBucket.get('left' as SlotId)?.name || 'left.jpg';
        const rightName = __imageFileBucket.get('right' as SlotId)?.name || 'right.jpg';

        // Prefer original Files from memory; else reconstruct from DataURL
        const leftFile =
          __imageFileBucket.get('left' as SlotId) ||
          (await dataURLToFile(leftDataUrl as string, leftName));
        const rightFile =
          __imageFileBucket.get('right' as SlotId) ||
          (await dataURLToFile(rightDataUrl as string, rightName));

        // Debug: inspect files before validation
        console.log('[FusionInventoryPanel] Prepared files before submit:', {
          leftFile,
          rightFile,
          leftSize: leftFile?.size,
          rightSize: rightFile?.size,
          leftType: leftFile?.type,
          rightType: rightFile?.type,
        });

        // Validate
        if (!(leftFile && rightFile && leftFile.size > 0 && rightFile.size > 0)) {
          console.warn('[FusionInventoryPanel] Skipping submit: invalid files.');
          setIsSubmittingPair(false);
          setIsSavingLocal(true); // fallback to SAVING... until fixed
          return;
        }

        const formData = new FormData();
        formData.append('image1', new File([leftFile], leftFile.name, { type: leftFile.type || 'image/jpeg' }));
        formData.append('image2', new File([rightFile], rightFile.name, { type: rightFile.type || 'image/jpeg' }));

        const res = await fetch('/api/inventory/fusion/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          throw new Error(`Upload failed: ${res.status} ${res.statusText}`);
        }

        const json = await res.json();
        const { jobId, statusUrl } = json || {};
        if (jobId) {
          setJobId(jobId);
          setLastJobId(jobId);
          // Immediately reflect queued status across both panels until polling updates it
          setFusionStatus('PENDING' as any);
          console.log('[FusionInventoryPanel] 3D job submitted:', { jobId, statusUrl });
          // 🔹 Ephemeral UI acknowledgement so users see a clear confirmation
          setSubmitAck('전송 완료');
          setSubmittedAt(Date.now());
          window.setTimeout(() => setSubmitAck(null), 3000);
        } else {
          throw new Error('Invalid response: jobId missing');
        }

        // Done
        setIsSubmittingPair(false);
        setIsSavingLocal(false);
      } else {
        // Only saved locally; acknowledge immediately for better UX on the first panel
        console.log('[FusionInventoryPanel] Saved locally. Waiting for the other image and/or other panel confirmation (this session).');
        setSubmitAck('저장됨 (LOCAL)');
        setSubmittedAt(Date.now());
        window.setTimeout(() => setSubmitAck(null), 2000);
        setIsSavingLocal(false);
      }
    } catch (e: any) {
      console.error('Create 3D error:', e);
      setUploadError(e?.message || 'Create 3D failed');
      setFusionStatus('FAILED' as any);
      // Reset so the user can retry
      setIsSubmittingPair(false);
      setIsSavingLocal(false);
    }
  };
  // [FUSION-INTEGRATION-1-END]

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileUpload(e.target.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const slotLabel = slotId.charAt(0).toUpperCase() + slotId.slice(1);

  return (
    <div className="flex flex-col h-full rounded-xl border border-emerald-400/40 bg-slate-800/60 backdrop-blur-sm p-4 shadow-lg shadow-emerald-400/10">
      {/* 상단 헤더 */}
      <div className="bg-slate-900/80 border border-emerald-400/30 rounded-lg p-3 mb-4">
        <div className="flex items-center space-x-2 mb-3">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          <h2 className="text-emerald-400 text-lg font-mono tracking-wider">
            {slotLabel} SPECIMEN
          </h2>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={specimen.status === 'ready' || isUploading}
            className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
              specimen.status === 'ready' || isUploading
                ? 'border-gray-500/60 bg-gray-500/10 text-gray-500 cursor-not-allowed'
                : 'border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20'
            }`}
          >
            {isUploading ? 'UPLOADING...' : specimen.status === 'ready' ? 'LOADED' : 'UPLOAD GLB / IMAGE'}
          </button>

          {specimen.status === 'ready' && (
            <button
              onClick={() => {
                // clear store
                clearSpecimen(slotId);
                // clear local preview + persisted data
                setImagePreviewUrl(null);
                setIsSavingLocal(false);
                localStorage.removeItem(getLsKeyBySlot(slotId));
                __imageFileBucket.delete(slotId);
                // clear per-session confirmation for this slot
                sessionStorage.removeItem(getSsKeyBySlot(slotId));
                // also clear rigging points in FusionChamber
                window.dispatchEvent(new CustomEvent('fusion:clear-markers'));
              }}
              className="px-3 py-1 text-xs font-mono rounded border border-red-400/60 bg-red-400/10 text-red-400 hover:bg-red-400/20 transition-colors"
            >
              CLEAR
            </button>
          )}

          {/* Create 3D button: enabled when both left/right images are selected */}
          <button
            onClick={handleCreate3D}
            disabled={create3DDisabled}
            className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
              !create3DDisabled
                ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20'
                : 'border-gray-500/60 bg-gray-500/10 text-gray-500 cursor-not-allowed'
            }`}
            title="이 패널 이미지를 로컬에 저장합니다. 두 이미지가 모두 저장되면 서버로 전송됩니다."
          >
            {create3DText}
          </button>

          {/* ephemeral submission ack */}
          {submitAck && (
            <span
              className="ml-auto px-2 py-0.5 text-[10px] leading-4 rounded border border-emerald-400/40 bg-emerald-400/10 text-emerald-200 font-mono"
              title={submittedAt ? new Date(submittedAt).toLocaleString() : undefined}
            >
              {submitAck}
            </span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.jpg,.jpeg,.png"
          className="hidden"
          onChange={handleFileInputChange}
        />
      </div>

      {/* 메인 콘텐츠 영역 */}
      <div className="flex-1 flex flex-col">
        {specimen.status === 'empty' ? (
          // 드래그 앤 드롭 영역
          <div
            className={`flex-1 border-2 border-dashed rounded-lg transition-colors flex flex-col items-center justify-center ${
              isDragOver
                ? 'border-emerald-400/60 bg-emerald-400/10'
                : 'border-emerald-400/30 bg-slate-900/20'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="text-emerald-300/60 text-center">
              <div className="text-4xl mb-2">📦</div>
              <div className="text-sm font-mono">
                DROP YOUR FILE HERE
              </div>
              <div className="text-xs font-mono mt-1 opacity-60">
                OR CLICK UPLOAD
              </div>
            </div>
          </div>
        ) : (
          // GLB 뷰어
          <div className="flex-1 relative">
            <div className="absolute inset-0 bg-slate-900/60 rounded-lg overflow-hidden">
              {imagePreviewUrl ? (
                <img
                  src={imagePreviewUrl}
                  alt={specimen.fileName || 'uploaded image'}
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              ) : specimen.glbUrl ? (
                <GLBViewer
                  glbUrl={specimen.glbUrl}
                  width="100%"
                  height="100%"
                />
              ) : specimen.imageUrl ? (
                <img
                  src={specimen.imageUrl}
                  alt={specimen.fileName || 'uploaded image'}
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              ) : null}
            </div>

            {/* 파일 정보 오버레이 */}
            <div className="absolute bottom-2 left-2 right-2 bg-slate-900/80 border border-emerald-400/30 rounded p-2">
              <div className="text-emerald-400 font-mono text-xs break-all">
                {specimen.fileName}
              </div>
              <div className="text-emerald-300/70 text-xs font-mono">
                {specimen.glbUrl ? '3D Model • Ready' : 'Image • Ready'}
              </div>
            </div>
          </div>
        )}

        {/* 상태 표시 */}
        <div className="mt-4 p-2 border border-emerald-400/30 rounded bg-slate-900/40">
          <div className="flex items-center justify-between">
            <div className="text-emerald-400 text-xs font-mono">
              STATUS
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                isUploading
                  ? 'bg-yellow-400 animate-pulse'
                  : specimen.status === 'ready'
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-gray-500'
              }`}></div>
              <div className="text-emerald-300/70 text-xs font-mono">
                {isUploading
                  ? 'UPLOADING'
                  : isSubmittingPair
                  ? 'SUBMITTING'
                  : isSavingLocal
                  ? 'SAVING (LOCAL)'
                  : specimen.status === 'ready'
                  ? ((specimens.left.status === 'ready' &&
                      specimens.right.status === 'ready' &&
                      !!localStorage.getItem(LS_KEY_LEFT) &&
                      !!localStorage.getItem(LS_KEY_RIGHT) &&
                      !!sessionStorage.getItem(SS_KEY_LEFT_CONF) &&
                      !!sessionStorage.getItem(SS_KEY_RIGHT_CONF))
                      ? 'READY (BOTH SAVED LOCALLY • PANELS CONFIRMED)'
                      : 'READY')
                  : 'EMPTY'}
              </div>
            </div>
          </div>
          {/* Server status readout removed */}
          {uploadError && (
            <div className="mt-2 text-red-400 text-xs font-mono break-words">
              ERROR: {uploadError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};