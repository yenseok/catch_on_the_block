import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Shader 코드 임포트
import magicCircleVertexShader from './shaders/magicCircleVertex.glsl?raw';
import magicCircleFragmentShader from './shaders/magicCircleFragment.glsl?raw';
import particleVertexShader from './shaders/particleVertex.glsl?raw';
import particleFragmentShader from './shaders/particleFragment.glsl?raw';

interface MagicCircleProps {
  position?: [number, number, number];
  scale?: number;
  color?: string;
  intensity?: number;
}

export const MagicCircle: React.FC<MagicCircleProps> = ({
  position = [0, 0, 0],
  scale = 1,
  color = '#ffffffff', // 보라색
  intensity = 1.0
}) => {
  const circleRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const particleMaterialRef = useRef<THREE.ShaderMaterial>(null);

  // 마법진 텍스처 생성 (Canvas로 동적 생성)
  const magicCircleTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // 투명 배경
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 마법진 그리기
    ctx.strokeStyle = 'white';
    ctx.fillStyle = 'white';
    ctx.lineWidth = 3;

    // 외곽 원들
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 200 - i * 30, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 별 모양
    const drawStar = (cx: number, cy: number, radius: number, points: number) => {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const angle = (i * Math.PI) / points;
        const r = i % 2 === 0 ? radius : radius * 0.4;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    };

    drawStar(centerX, centerY, 80, 6);

    // 내부 원형 문양들
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI * 2) / 8;
      const x = centerX + Math.cos(angle) * 120;
      const y = centerY + Math.sin(angle) * 120;

      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // 신비한 기호들 추가
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const symbols = ['◊', '◈', '※', '⟡', '◇', '⬢', '⬡', '⟐'];
    for (let i = 0; i < symbols.length; i++) {
      const angle = (i * Math.PI * 2) / symbols.length;
      const x = centerX + Math.cos(angle) * 160;
      const y = centerY + Math.sin(angle) * 160;
      ctx.fillText(symbols[i], x, y);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);

  // 마법진 머티리얼
  const circleMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: magicCircleTexture },
        uTime: { value: 0 },
        uOpacity: { value: intensity },
        uColor: { value: new THREE.Color(color) }
      },
      vertexShader: magicCircleVertexShader,
      fragmentShader: magicCircleFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
  }, [magicCircleTexture, color, intensity]);

  // 파티클 지오메트리와 머티리얼
  const { particleGeometry, particleMaterial } = useMemo(() => {
    const particleCount = 500;
    const geometry = new THREE.BufferGeometry();

    const positions = new Float32Array(particleCount * 3);
    const randoms = new Float32Array(particleCount);
    const lifetimes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;

      // 원형 영역 내에서 랜덤 위치
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 2.5 * scale;

      positions[i3] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.random() * 0.5; // 시작 높이
      positions[i3 + 2] = Math.sin(angle) * radius;

      randoms[i] = Math.random();
      lifetimes[i] = 2 + Math.random() * 3; // 2-5초 생명주기
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geometry.setAttribute('aLifetime', new THREE.BufferAttribute(lifetimes, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 8.0 },
        uColor: { value: new THREE.Color(color) }
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    return { particleGeometry: geometry, particleMaterial: material };
  }, [color, scale]);

  // 애니메이션 업데이트
  useFrame((state) => {
    const elapsed = state.clock.elapsedTime;

    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = elapsed;
    }

    if (particleMaterialRef.current) {
      particleMaterialRef.current.uniforms.uTime.value = elapsed;
    }

    // 마법진 회전
    if (circleRef.current) {
      circleRef.current.rotation.z = elapsed * 0.2;
    }
  });

  // 리소스 정리
  useEffect(() => {
    return () => {
      magicCircleTexture.dispose();
      circleMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [magicCircleTexture, circleMaterial, particleGeometry, particleMaterial]);

  return (
    <group position={position}>
      {/* 마법진 바닥 */}
      <mesh ref={circleRef} rotation={[-Math.PI / 2, 0, 0]} scale={[scale, scale, 1]}>
        <planeGeometry args={[5, 5, 1, 1]} />
        <shaderMaterial
          ref={materialRef}
          {...circleMaterial}
        />
      </mesh>

      {/* 파티클 시스템 */}
      <points ref={particlesRef} geometry={particleGeometry}>
        <shaderMaterial
          ref={particleMaterialRef}
          {...particleMaterial}
        />
      </points>
    </group>
  );
};

export default MagicCircle;