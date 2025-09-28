import React, { Suspense, useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { normalizeGLB } from "./normalizeGLB";

class GLBErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // console.error("GLB Error Boundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}

interface GLBModelProps {
  glbUrl: string;
}

const CanvasResizer = () => {
  const { gl, size } = useThree();

  useEffect(() => {
    // 강제로 Canvas 크기 재계산
    const forceResize = () => {
      gl.setSize(size.width, size.height, false);
    };

    // 여러 타이밍에 크기 재계산 시도
    forceResize();
    const timer1 = setTimeout(forceResize, 100);
    const timer2 = setTimeout(forceResize, 300);
    const timer3 = setTimeout(forceResize, 500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [gl, size]);

  return null;
};

interface GLBModelProps {
  glbUrl: string;
  autoRotate?: boolean;
}

const GLBModel: React.FC<GLBModelProps> = ({ glbUrl, autoRotate = false }) => {
  // console.log("GLBModel - Attempting to load:", glbUrl);

  const { scene } = useGLTF(glbUrl);
  const meshRef = useRef<THREE.Group>(null);
  const [normalizedScene, setNormalizedScene] = useState<THREE.Object3D | null>(
    null
  );

  // console.log("GLBModel - scene loaded:", scene);

  // Apply normalization when scene loads
  useEffect(() => {
    if (scene && !normalizedScene) {
      // console.log("GLBModel - Applying normalization...");
      try {
        // Clone the scene to avoid modifying the original
        const clonedScene = scene.clone();
        normalizeGLB(clonedScene, {
          targetFootprint: 1.08,
          preferHeight: false,
        });
        setNormalizedScene(clonedScene);
        // console.log("GLBModel - Normalization complete");
      } catch (error) {
        console.error("GLBModel - Normalization failed:", error);
        // Fallback to original scene if normalization fails
        setNormalizedScene(scene);
      }
    }
  }, [scene, normalizedScene]);

  useFrame((_, delta) => {
    if (meshRef.current && autoRotate) {
      meshRef.current.rotation.y += delta * 0.8;
    }
  });

  if (!scene) {
    throw new Error(`Failed to load GLB file: ${glbUrl}`);
  }

  if (!normalizedScene) {
    return null; // Loading state
  }

  return (
    <group ref={meshRef}>
      <primitive object={normalizedScene} />
    </group>
  );
};

interface GLBViewerProps {
  glbUrl: string;
  width?: string;
  height?: string;
  cameraDistance?: number;
  modelScale?: number;
  autoRotate?: boolean;
}

export const GLBViewer: React.FC<GLBViewerProps> = ({
  glbUrl,
  width,
  height,
  autoRotate = false,
}) => {
  const [mounted, setMounted] = useState(false);
  const [canvasError, setCanvasError] = useState(false);

  const normalizedGlbUrl = useMemo(() => {
    // glbUrl이 없는 경우 빈 문자열 반환
    if (!glbUrl) {
      return "";
    }

    // blob: URL이거나 이미 절대 경로로 시작하는 경우 그대로 사용
    if (
      glbUrl.startsWith("blob:") ||
      glbUrl.startsWith("/") ||
      glbUrl.startsWith("http")
    ) {
      return glbUrl;
    }
    // 상대 경로인 경우 /assets/ 추가
    return `/assets/${glbUrl}`;
  }, [glbUrl]);

  // 간단한 마운트 지연으로 레이아웃 안정화
  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // console.log("GLBViewer - Original URL:", glbUrl);
  // console.log("GLBViewer - Normalized URL:", normalizedGlbUrl);
  // console.log("GLBViewer - Mounted:", mounted);
  // console.log("GLBViewer - Container dimensions:", { width, height });

  if (!normalizedGlbUrl) {
    return (
      <div style={{ width, height, position: "relative", zIndex: 1 }}>
        <div className="flex items-center justify-center h-full text-gray-500">
          No 3D model available
        </div>
      </div>
    );
  }

  return (
    <div style={{ width, height, position: "relative", zIndex: 1 }}>
      {canvasError ? (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#1e293b",
            color: "#64748b",
            fontSize: "12px",
            fontFamily: "monospace",
          }}
        >
          WebGL Error - Model unavailable
        </div>
      ) : mounted ? (
        <Canvas
          camera={{ position: [0, 1, 3], fov: 45 }}
          style={{ width: "100%", height: "100%", display: "block" }}
          onError={(error) => {
            console.error("Canvas error:", error);
            setCanvasError(true);
          }}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: false,
            powerPreference: "default",
            failIfMajorPerformanceCaveat: false,
          }}
          dpr={Math.min(window.devicePixelRatio, 2)}
        >
          <CanvasResizer />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />

          <GLBErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GLBModel glbUrl={normalizedGlbUrl} autoRotate={autoRotate} />
            </Suspense>
          </GLBErrorBoundary>
        </Canvas>
      ) : null}
    </div>
  );
};
