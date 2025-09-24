import { useRef, useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { useAnimalStore } from "../../stores/animalStore";
import { MagicCircleScene } from "../effects/MagicCircleScene";

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { normalizeGLB } from "../../utils/normalizeGLB";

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
  onSetTest: _onSetTest,
}: FusionInventoryPanelProps) => {
  const { selectedAnimals, clearSelectedAnimals } = useAnimalStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  // dynamic bottom padding so the scroll area doesn't go under the fixed progress panel
  const [bottomPad, setBottomPad] = useState<number>(96);

  useEffect(() => {
    const el = document.getElementById('experiment-progress');
    if (!el) return;

    const update = () => {
      const h = el.getBoundingClientRect().height || 0;
      setBottomPad(h + 16); // add a small breathing room
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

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

  // === GLB 인라인 프리뷰: 업로드한 GLB 자체를 띄우고, 밑에 마법진은 상위에서 깔아줌 ===
  const GlbSummonInlinePreview: React.FC<{ file: File }> = ({ file }) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const url = useMemo(() => URL.createObjectURL(file), [file]);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
      if (!mountRef.current) return;

      const w = Math.max(1, Math.round(mountRef.current.clientWidth || 300));
      const h = Math.max(1, Math.round(mountRef.current.clientHeight || 240));

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      const stableDPR = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(stableDPR);
      renderer.setSize(w, h);
      mountRef.current.appendChild(renderer.domElement);
      // Allow page/panel scroll to pass through the WebGL canvas
      renderer.domElement.style.pointerEvents = 'none';
      renderer.domElement.style.touchAction = 'none';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(0, 1.2, 3.2);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enabled = false;
      controls.enableDamping = false;
      controls.enableZoom = false;
      controls.enableRotate = false;
      controls.enablePan = false;
      controls.minDistance = 1.4;
      controls.maxDistance = 5;
      controls.target.set(0, 0.8, 0);

      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
      const dir = new THREE.DirectionalLight(0xffffff, 0.7);
      dir.position.set(3, 5, 4);
      scene.add(dir);

      const loader = new GLTFLoader();
      const draco = new DRACOLoader();
      draco.setDecoderPath("https://www.gstatic.com/draco/v1/decoders/");
      loader.setDRACOLoader(draco);
      loader.setMeshoptDecoder(MeshoptDecoder);

      const ktx2Loader = new KTX2Loader();
      ktx2Loader.setTranscoderPath('https://www.gstatic.com/basis-universal/');
      ktx2Loader.detectSupport(renderer);
      loader.setKTX2Loader(ktx2Loader);

      console.log('GLTFLoader setup complete with Draco, Meshopt, and KTX2 support');
      let root: THREE.Object3D | null = null;
      let spinGroup: THREE.Group | null = null;

      loader.load(
        url,
        (gltf) => {
          root = gltf.scene;
          // 머티리얼 보정
          root.traverse((o: any) => {
            if (o.isMesh) {
              o.castShadow = false;
              o.receiveShadow = false;
              if (o.material && o.material.emissive) {
                o.material.emissiveIntensity = 0.25;
              }
            }
          });

          // === Normalize: upright(Y-up), center(0,0,0), snap-to-floor(y=0), scale to target footprint ===
          console.log('🔄 Normalizing GLB model...');
          const { finalSize } = normalizeGLB(root, { targetFootprint: 1.08, preferHeight: false });
          const size = finalSize; // use normalized size for effects & camera
          console.log('✅ GLB normalization complete, final size:', size);

          // 5) 카메라 프레이밍 자동화 (정규화된 크기 기준) with better visibility
          let maxDim = Math.max(size.x, size.y, size.z);
          if (maxDim < 1e-4) maxDim = 1;

          const fovRad = THREE.MathUtils.degToRad(camera.fov * 0.5);
          const fitDist = maxDim / (2 * Math.tan(fovRad));
          const dist = Math.max(2.5, fitDist * 1.8);

          camera.position.set(0, Math.max(0.8, maxDim * 0.5), dist);
          camera.near = Math.max(0.01, maxDim / 500);
          camera.far = Math.max(100, maxDim * 100);
          camera.updateProjectionMatrix();

          // Create a pivot group at world origin so rotation happens in-place
          spinGroup = new THREE.Group();
          spinGroup.position.set(0, 0, 0);
          scene.add(spinGroup);
          spinGroup.add(root);

          // === Floor aura directly under the model (in-scene, not CSS) ===
          // Create a small radial-gradient texture via canvas for additive glow
          const makeAuraTexture = () => {
            const c = document.createElement("canvas");
            c.width = 256; c.height = 256;
            const g = c.getContext("2d")!;
            const grd = g.createRadialGradient(128, 180, 10, 128, 180, 120);
            grd.addColorStop(0.0, "rgba(255, 255, 255, 0.95)");
            grd.addColorStop(0.35, "rgba(255, 255, 255, 0.55)");
            grd.addColorStop(0.7, "rgba(255, 255, 255, 0.18)");
            grd.addColorStop(1.0, "rgba(255, 255, 255, 0)");
            g.fillStyle = grd;
            g.fillRect(0, 0, 256, 256);
            const tex = new THREE.CanvasTexture(c);
            tex.anisotropy = 8;
            tex.needsUpdate = true;
            return tex;
          };
          const auraTex = makeAuraTexture();
          const auraMat = new THREE.MeshBasicMaterial({
            map: auraTex,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          // radius based on model footprint
          const auraRadius = (Math.max(size.x, size.z) || 1) * 0.75;
          const auraGeo = new THREE.CircleGeometry(auraRadius, 64);
          const auraPlane = new THREE.Mesh(auraGeo, auraMat);
          auraPlane.rotation.x = -Math.PI / 2;
          auraPlane.position.set(0, 0.0001, 0); // virtually on the ground
          // slightly widen in X to look like an ellipse on the floor
          auraPlane.scale.set(1.6, 1.0, 1.3);
          auraPlane.renderOrder = 0;
          spinGroup.add(auraPlane);

          // === Upward light column (starts at floor, expands upward) ===
          const makeBeamTexture = () => {
            const c = document.createElement("canvas");
            c.width = 256; c.height = 512;
            const g = c.getContext("2d")!;
            // vertical gradient: bright at the bottom (floor), fade to transparent up
            const grad = g.createLinearGradient(0, 512, 0, 0);
            grad.addColorStop(0.00, "rgba(255, 255, 255, 0.85)");
            grad.addColorStop(0.15, "rgba(255, 255, 255, 0.73)");
            grad.addColorStop(0.45, "rgba(255, 255, 255, 0.22)");
            grad.addColorStop(0.80, "rgba(255, 255, 255, 0.1)");
            grad.addColorStop(1.00, "rgba(255,255,255,0.00)");
            g.fillStyle = grad;
            g.fillRect(0, 0, c.width, c.height);
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.anisotropy = 8;
            tex.needsUpdate = true;
            return tex;
          };
          const beamTex = makeBeamTexture();
          // transparent, additive column
          const beamMat = new THREE.MeshBasicMaterial({
            map: beamTex,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          // Cylinder that is slightly larger than model footprint; height proportional to model height
          const beamHeight = Math.max(1.6, size.y * 1.6);
          const beamRadius = Math.max(0.55, Math.max(size.x, size.z) * 0.55);
          const beamGeo = new THREE.CylinderGeometry(beamRadius, beamRadius * 1.25, beamHeight, 32, 1, true);
          const beamMesh = new THREE.Mesh(beamGeo, beamMat);
          // Start at floor (y=0), so place center at half height
          beamMesh.position.set(0, beamHeight * 0.5, 0);
          beamMesh.renderOrder = 1;
          // Soften top edge
          beamMesh.rotation.y = Math.PI * 0.0;
          spinGroup.add(beamMesh);

          // Ensure the model renders in front of the beam (but still receives the glow visually):

          if (root) root.renderOrder = 3;
          if (spinGroup) spinGroup.renderOrder = 3;

          // camera target: 객체 중심을 바라보게 설정
          const targetY = Math.max(0.3, size.y * 0.4);
          controls.target.set(0, targetY, 0);
          camera.lookAt(0, targetY, 0);

          console.log('Model loaded and positioned:', {
            size: { x: size.x.toFixed(2), y: size.y.toFixed(2), z: size.z.toFixed(2) },
            maxDim: maxDim.toFixed(2),
            cameraPos: camera.position,
            targetY: targetY.toFixed(2)
          });
        },
        undefined,
        (err) => {
          console.error("GLB load error:", err);
          const errorMsg = (err as any)?.message || err?.toString() || "GLB load failed";
          console.log('Detailed error info:', { error: err, url, fileSize: file.size });
        }
      );

      // 부유/자동회전
      let raf = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        const t = clock.getElapsedTime();
        if (spinGroup) spinGroup.rotation.y = t * 0.4; // rotate around group pivot at origin
        // ❌ 모델 부유 애니메이션 제거: 바닥에 모델을 고정
        // if (root) {
        //   root.position.y = Math.sin(t * 1.1) * 0.04 + 0.02;
        // }
        // controls.update(); // controls disabled
        renderer.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      animate();

      // ResizeObserver to avoid jitter on scroll/overflow showing/hiding
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cw = Math.max(1, Math.round(entry.contentRect.width));
          const ch = Math.max(1, Math.round(entry.contentRect.height));
          renderer.setSize(cw, ch, false);
          camera.aspect = cw / ch;
          camera.updateProjectionMatrix();
        }
      });
      ro.observe(mountRef.current);

      const el = mountRef.current;
      return () => {
        cancelAnimationFrame(raf);
        if (el?.contains(renderer.domElement)) el.removeChild(renderer.domElement);
        ro.disconnect();
        renderer.dispose();
        if (root) scene.remove(root);
        if (spinGroup) scene.remove(spinGroup);
        // Dispose decoders
        try { draco.dispose(); } catch (e) { console.warn('Draco dispose error:', e); }
        try { ktx2Loader.dispose(); } catch (e) { console.warn('KTX2 dispose error:', e); }
        URL.revokeObjectURL(url);
      };
    }, [url]);

    return (
      <div ref={mountRef} className="absolute inset-0">
        {loadError && (
          <div className="absolute bottom-2 right-2 text-[11px] text-red-300 bg-red-900/60 px-2 py-1 rounded pointer-events-none">
            {loadError}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <style>{`
        /* Hide scrollbar cross-browser for elements with .hide-scrollbar */
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>
      <div className="hide-scrollbar flex flex-col h-full max-h-screen overflow-y-auto rounded-xl border border-emerald-400/40 bg-slate-800/60 backdrop-blur-sm p-4 shadow-lg shadow-emerald-400/10">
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

      {/* === Scrollable content area (lists) === */}
      <div
        className="flex-1 min-h-0 space-y-4"
        style={{ paddingBottom: bottomPad }}
      >

   

      {/* 업로드된 파일 목록 */}
      {uploadedFiles.length > 0 && (
        <div
          className={isDragOver ? "rounded-lg ring-2 ring-emerald-400/60 bg-emerald-400/5" : ""}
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
                key={`${file.name}-${file.size}-${index}`}
                className="relative"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                {/* 프리뷰: 카드 크롬 제거, 투명 배경으로 바로 객체 + 오라 */}
                <div className="relative">
                  {/* 오라/마법진 오버레이: 이미지에만 사용 (GLB는 내부 씬에서 생성) */}
                  {file.preview && (
                    <div className="absolute inset-x-0 bottom-0 md:bottom-[12%] h-2/3 pointer-events-none z-0">
                      <MagicCircleScene
                        isVisible={true}
                        color="#ffffff"
                        intensity={1.7}
                        className="absolute inset-0"
                      />
                      <div
                        className="absolute left-1/2 bottom-6 md:bottom-8 w-[72%] max-w-[560px] h-[46%] -translate-x-1/2 pointer-events-none select-none"
                        style={{
                          background:
                            "radial-gradient(ellipse at 50% 100%, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.55) 35%, rgba(255, 255, 255, 0.22) 65%, rgba(255, 255, 255, 0) 85%)",
                          filter: "blur(6px)",
                          opacity: 0.9,
                          transform: "translateX(-50%) scaleY(0.42)",
                          transformOrigin: "50% 100%",
                          zIndex: 0,
                          mixBlendMode: "screen",
                        }}
                      />
                    </div>
                  )}

                  {/* 업로드한 객체 자체가 직접 떠 있음 */}
                  <div className="relative h-72 z-10 grid place-items-center">
                    {file.preview ? (
                      <motion.img
                        src={file.preview}
                        alt={file.name}
                        className="max-h-[80%] max-w-[90%] object-contain drop-shadow-[0_22px_34px_rgba(255,255,255,0.55)]"
                        initial={{ y: 18, opacity: 0, scale: 0.98 }}
                        animate={{ y: [0, -12, 0], opacity: 1, scale: 1 }}
                        transition={{
                          y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                          opacity: { duration: 0.6 }
                        }}
                      />
                    ) : isGLBFile(file.name, file.type) ? (
                      <div className="relative w-full h-full">
                        <GlbSummonInlinePreview file={file.file} />
                      </div>
                    ) : (
                      <div className="text-emerald-400 text-2xl">{getFileIcon(file.name, file.type)}</div>
                    )}
                  </div>
                </div>

                {/* 정보 패널: 내용 많으면 스크롤 */}
                <div className="mt-2 border-t border-emerald-400/20">
                  <div className="max-h-24 overflow-y-auto pr-1 space-y-1">
                    <div className="text-emerald-400 font-mono text-sm break-all">{file.name}</div>
                    <div className="text-emerald-300/70 text-xs font-mono">
                      {file.size} • {isGLBFile(file.name, file.type) ? '3D Model' : file.type || 'Unknown'}
                    </div>
                    <motion.div
                      className="text-purple-400/80 text-[11px] font-mono"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      ⚡ SUMMONED ⚡
                    </motion.div>
                  </div>
                  <div className="flex justify-end">
                    <motion.button
                      onClick={() => removeFile(index)}
                      className="text-red-400/70 hover:text-red-300 text-sm transition-colors p-1"
                      whileHover={{ scale: 1.12 }}
                      whileTap={{ scale: 0.92 }}
                      aria-label="remove file"
                    >
                      ✕
                    </motion.button>
                  </div>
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

      {/* end scroll container */}
      </div>
    </div>
    </>
  );
};