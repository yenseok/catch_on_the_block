import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { MagicCircle } from './MagicCircle';

interface MagicCircleSceneProps {
  isVisible: boolean;
  color?: string;
  intensity?: number;
  className?: string;
}

export const MagicCircleScene: React.FC<MagicCircleSceneProps> = ({
  isVisible,
  color = '#ffffffff',
  intensity = 1.0,
  className = ''
}) => {
  if (!isVisible) return null;

  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}>
      <Canvas
        camera={{ position: [0, 5, 0], lookAt: [0, 0, 0] }}
        style={{ width: '100%', height: '100%' }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.1} />
          <MagicCircle
            position={[0, 0, 0]}
            scale={1}
            color={color}
            intensity={intensity}
          />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default MagicCircleScene;