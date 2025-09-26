import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { useFusionStore, type SlotId } from "../../stores/fusionStore";
import { GLBViewer } from "../../utils/GLBViewer";

// Derive specimen type from the store without referencing a value
type StoreState = ReturnType<typeof useFusionStore.getState>;
type StoreSpecimen = StoreState['specimens'][SlotId];
type ExtendedSpecimen = StoreSpecimen & { imageUrl?: string };

interface FusionInventoryPanelProps {
  slotId: SlotId;
}

export const FusionInventoryPanel = ({ slotId }: FusionInventoryPanelProps) => {
  const { specimens, uploadMock, clearSpecimen, setJobId } = useFusionStore();
  const specimen = specimens[slotId] as ExtendedSpecimen;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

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
      // Get both files from store for API upload
      const store = useFusionStore.getState();
      const otherSlotId = slotId === 'left' ? 'right' : 'left';
      const otherSpecimen = store.specimens[otherSlotId];

      // First, update local state for immediate UI feedback
      uploadMock(slotId, file);

      // If we have both files, send to API
      if (otherSpecimen.status === 'ready') {
        const formData = new FormData();

        // Convert current file to the required format
        const currentFile = new File([file], file.name, { type: file.type });

        // We need to recreate the other file from the specimen data
        // For now, we'll store the original file data in the specimen
        // This is a limitation - we need to modify the store to keep original File objects

        if (slotId === 'left') {
          formData.append('image1', currentFile);
          // For now, skip the second image until we have both files properly
        } else {
          formData.append('image2', currentFile);
          // For now, skip the first image until we have both files properly
        }

        const response = await fetch('/api/inventory/fusion/upload', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        const { jobId, statusUrl } = result;

        // Store jobId in the fusion store for later use
        setJobId(jobId);
        console.log('Upload successful, jobId:', jobId);

      } else {
        console.log('Waiting for second file before API upload');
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
              onClick={() => clearSpecimen(slotId)}
              className="px-3 py-1 text-xs font-mono rounded border border-red-400/60 bg-red-400/10 text-red-400 hover:bg-red-400/20 transition-colors"
            >
              CLEAR
            </button>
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
              {specimen.glbUrl ? (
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
                {isUploading ? 'UPLOADING' : specimen.status === 'ready' ? 'READY' : 'EMPTY'}
              </div>
            </div>
          </div>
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