import React, { Suspense, useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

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
    const forceResize = () => {
      gl.setSize(size.width, size.height, false);
    };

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
  const { scene } = useGLTF(glbUrl);
  const meshRef = useRef<THREE.Group>(null);
  const [normalizedScene, setNormalizedScene] = useState<THREE.Object3D | null>(
    null
  );

  // Apply normalization and front-facing rotation when scene loads
  useEffect(() => {
    if (scene && !normalizedScene) {
      try {
        const clonedScene = scene.clone();

        // 간단한 정규화 수행
        const box = new THREE.Box3().setFromObject(clonedScene);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        // 크기 정규화 (가장 큰 축을 1.0으로)
        const maxSize = Math.max(size.x, size.y, size.z);
        if (maxSize > 0) {
          const scale = 1.0 / maxSize;
          clonedScene.scale.setScalar(scale);
        }

        // 중심 이동 (바닥에 맞추기)
        clonedScene.position.set(-center.x, -box.min.y, -center.z);

        // 모든 모델이 정면을 바라보도록 회전 조정
        // Y축 기준으로 180도 회전하여 정면으로 맞춤
        clonedScene.rotation.y = Math.PI;

        setNormalizedScene(clonedScene);
      } catch (error) {
        console.error("Market GLB normalization failed:", error);
        // 에러가 발생해도 기본 회전은 적용
        const fallbackScene = scene.clone();
        fallbackScene.rotation.y = Math.PI;
        setNormalizedScene(fallbackScene);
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

interface MarketGLBViewerProps {
  glbUrl: string;
  width?: string;
  height?: string;
  cameraDistance?: number;
  modelScale?: number;
  autoRotate?: boolean;
}

export const MarketGLBViewer: React.FC<MarketGLBViewerProps> = ({
  glbUrl,
  width,
  height,
  autoRotate = false,
}) => {
  const [mounted, setMounted] = useState(false);
  const [canvasError, setCanvasError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const normalizedGlbUrl = useMemo(() => {
    if (!glbUrl) {
      return "";
    }

    if (
      glbUrl.startsWith("blob:") ||
      glbUrl.startsWith("/") ||
      glbUrl.startsWith("http")
    ) {
      return glbUrl;
    }
    return `/assets/${glbUrl}`;
  }, [glbUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 300);

    return () => {
      clearTimeout(timer);
      // WebGL 컨텍스트 정리
      setMounted(false);
    };
  }, []);

  // 컴포넌트 언마운트 시 WebGL 리소스 정리
  useEffect(() => {
    return () => {
      // Canvas의 WebGL 컨텍스트 정리
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const gl = canvas.getContext('webgl') as WebGLRenderingContext | null ||
                  canvas.getContext('webgl2') as WebGL2RenderingContext | null ||
                  canvas.getContext('experimental-webgl') as WebGLRenderingContext | null;

        if (gl) {
          const loseContext = gl.getExtension('WEBGL_lose_context');
          if (loseContext) {
            loseContext.loseContext();
          }
        }
      }
    };
  }, []);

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
          ref={canvasRef}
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