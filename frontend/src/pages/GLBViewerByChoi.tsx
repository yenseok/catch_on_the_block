import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';

interface GLBModelProps {
  glbUrl: string;
  autoRotate?: boolean;
}

const GLBModel: React.FC<GLBModelProps> = ({ glbUrl, autoRotate = false }) => {
  console.log('GLBModel loading:', glbUrl);

  try {
    const { scene } = useGLTF(glbUrl);
    const meshRef = useRef<any>();

    useFrame((state, delta) => {
      if (autoRotate && meshRef.current) {
        meshRef.current.rotation.y += delta * 0.5;
      }
    });

    console.log('GLBModel loaded successfully:', glbUrl, scene);
    return <primitive ref={meshRef} object={scene} scale={1.5} />;
  } catch (error) {
    console.error('GLBModel loading error:', error);
    return (
      <mesh>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="#FF6B6B" />
      </mesh>
    );
  }
};

interface GLBViewerProps {
  glbUrl: string;
  width?: string;
  height?: string;
  autoRotate?: boolean;
  enableControls?: boolean;
}

export const GLBViewerByChoi = ({ 
  glbUrl, 
  width = "200px", 
  height = "200px",
  autoRotate = true,
  enableControls = true
}:GLBViewerProps) => {
  return (
    <div style={{ width, height }}>
      <Canvas 
        camera={{ position: [0, 0, 5], fov: 50 }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} />
        <pointLight position={[-10, -10, -5]} intensity={0.3} />
        
        <Suspense fallback={
          <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#E5E7EB" />
          </mesh>
        }>
          <GLBModel glbUrl={glbUrl} autoRotate={autoRotate} />
        </Suspense>
        
        {enableControls && (
          <OrbitControls 
            enableZoom={false}
            enablePan={false}
            autoRotate={false}
            maxPolarAngle={Math.PI / 2}
            minPolarAngle={Math.PI / 3}
          />
        )}
      </Canvas>
    </div>
  );
};