import React, { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

interface GLBModelProps {
  glbUrl: string;
}

const GLBModel: React.FC<GLBModelProps> = ({ glbUrl }) => {
  const { scene } = useGLTF(glbUrl);
  const meshRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (meshRef.current) {
      // 시계 방향으로 회전 (Y축 기준)
      meshRef.current.rotation.y += delta * 0.8; // 회전 속도 조절 가능
    }
  });

  return (
    <group ref={meshRef}>
      <primitive object={scene} />
    </group>
  );
};

interface GLBViewerProps {
  glbUrl: string;
  width?: string;
  height?: string;
  cameraDistance?: number;
  modelScale?: number;
}

export const GLBViewerByChoi: React.FC<GLBViewerProps> = ({
  glbUrl,
  width,
  height,
}) => {
  const normalizedGlbUrl = useMemo(() => {
    // 이미 절대 경로로 시작하는 경우 그대로 사용
    if (glbUrl.startsWith("/") || glbUrl.startsWith("http")) {
      return glbUrl;
    }
    // 상대 경로인 경우 /assets/ 추가
    return `/assets/${glbUrl}`;
  }, [glbUrl]);

  console.log("GLBViewerByChoi - Original URL:", glbUrl);
  console.log("GLBViewerByChoi - Normalized URL:", normalizedGlbUrl);

  return (
    <div style={{ width, height, position: "relative", zIndex: 1 }}>
      <Canvas
        camera={{ position: [0, 0, 4], fov: 50 }}
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        <Suspense
          fallback={
            <mesh>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="gray" />
            </mesh>
          }
        >
          <GLBModel glbUrl={normalizedGlbUrl} />
        </Suspense>
      </Canvas>
    </div>
  );
};
