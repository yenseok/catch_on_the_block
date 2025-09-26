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
  const { specimens, uploadMock, clearSpecimen } = useFusionStore();
  const specimen = specimens[slotId] as ExtendedSpecimen;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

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

  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;

    const file = files[0];
    if (file && isValidFile(file)) {
      console.log(`FusionInventoryPanel - Uploading file for ${slotId}:`, file.name);
      uploadMock(slotId, file);
      console.log(`FusionInventoryPanel - File uploaded successfully for ${slotId}`);
    } else {
      console.warn(`FusionInventoryPanel - Invalid file for ${slotId}:`, file?.name);
    }

    // Reset input value
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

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
            disabled={specimen.status === 'ready'}
            className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
              specimen.status === 'ready'
                ? 'border-gray-500/60 bg-gray-500/10 text-gray-500 cursor-not-allowed'
                : 'border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20'
            }`}
          >
            {specimen.status === 'ready' ? 'LOADED' : 'UPLOAD GLB / IMAGE'}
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
                specimen.status === 'ready'
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-gray-500'
              }`}></div>
              <div className="text-emerald-300/70 text-xs font-mono">
                {specimen.status === 'ready' ? 'READY' : 'EMPTY'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};  