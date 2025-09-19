import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { useAnimalStore } from "../../stores/animalStore";
import { MagicCircleScene } from "../effects/MagicCircleScene";

interface FusionInventoryPanelProps {
  onSetTest: () => void;
}

interface UploadedFile {
  file: File;
  name: string;
  size: string;
  type: string;
  preview?: string;
}

export const FusionInventoryPanel = ({
  onSetTest,
}: FusionInventoryPanelProps) => {
  const { selectedAnimals, clearSelectedAnimals } = useAnimalStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isValidFile = (file: File): boolean => {
    const isImage = file.type.startsWith('image/');
    const isGLB = file.name.toLowerCase().endsWith('.glb') || file.type === 'model/gltf-binary';
    return isImage || isGLB;
  };

  const handleFileUpload = (files: FileList | null) => {
    if (!files) return;

    Array.from(files).forEach(file => {
      if (uploadedFiles.length < 2 && isValidFile(file)) {
        const newFile: UploadedFile = {
          file,
          name: file.name,
          size: formatFileSize(file.size),
          type: file.type,
        };

        // 이미지 파일인 경우 미리보기 생성
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            newFile.preview = e.target?.result as string;
            setUploadedFiles(prev => [...prev, newFile].slice(0, 2));
          };
          reader.readAsDataURL(file);
        } else {
          setUploadedFiles(prev => [...prev, newFile].slice(0, 2));
        }
      }
    });

    // Reset input value
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    handleFileUpload(event.target.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (fileName: string, type: string) => {
    if (type.startsWith('image/')) return '🖼️';
    if (fileName.toLowerCase().endsWith('.glb') || type === 'model/gltf-binary') return '🧊';
    return '📁';
  };

  const isGLBFile = (fileName: string, type: string) => {
    return fileName.toLowerCase().endsWith('.glb') || type === 'model/gltf-binary';
  };

  return (
    <div className="h-full rounded-xl border border-emerald-400/40 bg-slate-800/60 backdrop-blur-sm p-4 shadow-lg shadow-emerald-400/10">
      {/* 상단 패널 헤더 */}
      <div className="bg-slate-900/80 border border-emerald-400/30 rounded-lg p-3 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <h2 className="text-emerald-400 text-lg font-mono tracking-wider">
              SELECT SPECIES
            </h2>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1 text-xs font-mono rounded border border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20 transition-colors"
          >
            UPLOAD FILES ({uploadedFiles.length}/2)
          </button>
          <button
            onClick={() => {
              clearSelectedAnimals();
              setUploadedFiles([]);
            }}
            className="px-3 py-1 text-xs font-mono rounded border border-slate-400/60 bg-slate-400/10 text-slate-300 hover:bg-slate-400/20 transition-colors"
          >
            CLEAR ALL
          </button>
        </div>

        {/* 숨겨진 파일 입력 */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.glb"
          className="hidden"
          onChange={handleFileInputChange}
          disabled={uploadedFiles.length >= 2}
        />
      </div>

   

      {/* 업로드된 파일 목록 */}
      {uploadedFiles.length > 0 && (
        <div
          className="mb-4"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <h3 className="text-emerald-400 font-mono text-sm font-bold mb-2">
            UPLOADED FILES
          </h3>
          <div className="space-y-4">
            {uploadedFiles.map((file, index) => (
              <motion.div
                key={index}
                className="relative"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                {/* Three.js 3D 마법진 */}
                <MagicCircleScene
                  isVisible={true}
                  color="#9333ea"
                  intensity={0.8}
                  className="rounded-lg overflow-hidden"
                />

                {/* 파일 컨테이너 */}
                <motion.div
                  className="relative z-10 flex items-center gap-3 p-4 rounded-lg border border-emerald-400/30 bg-slate-900/80 backdrop-blur-sm"
                  animate={{
                    boxShadow: [
                      '0 0 20px rgba(147, 51, 234, 0.3)',
                      '0 0 30px rgba(147, 51, 234, 0.5)',
                      '0 0 20px rgba(147, 51, 234, 0.3)'
                    ]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {/* 파일 미리보기 */}
                  <div className="w-16 h-16 rounded border border-emerald-400/40 bg-slate-800/60 flex items-center justify-center overflow-hidden">
                    {file.preview ? (
                      // 이미지 미리보기
                      <motion.img
                        src={file.preview}
                        alt={file.name}
                        className="w-full h-full object-cover rounded"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", duration: 0.8 }}
                      />
                    ) : isGLBFile(file.name, file.type) ? (
                      // GLB 파일 회전 아이콘
                      <motion.div
                        className="text-cyan-400 text-2xl"
                        animate={{ rotateY: 360 }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      >
                        🧊
                      </motion.div>
                    ) : (
                      <div className="text-emerald-400 text-xl">
                        {getFileIcon(file.name, file.type)}
                      </div>
                    )}
                  </div>

                  {/* 파일 정보 */}
                  <div className="flex-1">
                    <div className="text-emerald-400 font-mono text-sm truncate">
                      {file.name}
                    </div>
                    <div className="text-emerald-300/60 text-xs font-mono">
                      {file.size} • {isGLBFile(file.name, file.type) ? '3D Model' : file.type || 'Unknown'}
                    </div>
                    <motion.div
                      className="text-purple-400/80 text-xs font-mono mt-1"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      ⚡ SUMMONED ⚡
                    </motion.div>
                  </div>

                  {/* 삭제 버튼 */}
                  <motion.button
                    onClick={() => removeFile(index)}
                    className="text-red-400/60 hover:text-red-400 text-sm transition-colors p-1"
                    whileHover={{ scale: 1.2 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    ✕
                  </motion.button>
                </motion.div>

                {/* 오라 파티클 효과 */}
                <div className="absolute inset-0 pointer-events-none">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute w-1 h-1 bg-purple-400/40 rounded-full"
                      style={{
                        left: `${Math.random() * 100}%`,
                        top: `${Math.random() * 100}%`,
                      }}
                      animate={{
                        y: [-20, -40, -20],
                        opacity: [0, 1, 0],
                        scale: [0, 1, 0],
                      }}
                      transition={{
                        duration: 3 + Math.random() * 2,
                        repeat: Infinity,
                        delay: Math.random() * 2,
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* 선택된 표본 목록 */}
      <div
        className="space-y-2"
        onDragOver={uploadedFiles.length < 2 ? handleDragOver : undefined}
        onDragLeave={uploadedFiles.length < 2 ? handleDragLeave : undefined}
        onDrop={uploadedFiles.length < 2 ? handleDrop : undefined}
      >
        {selectedAnimals.length === 0 && uploadedFiles.length === 0 && (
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

      <div
        className="mt-4 p-3 rounded border border-cyan-400/30 bg-cyan-400/5"
        onDragOver={uploadedFiles.length < 2 ? handleDragOver : undefined}
        onDragLeave={uploadedFiles.length < 2 ? handleDragLeave : undefined}
        onDrop={uploadedFiles.length < 2 ? handleDrop : undefined}
      >
        <div className="text-cyan-400 text-xs font-mono">SYSTEM NOTE:</div>
        <div className="text-cyan-300/80 text-xs font-mono mt-1">
          Load 2 files or specimens to enable fusion protocol
        </div>
      </div>
    </div>
  );
};
