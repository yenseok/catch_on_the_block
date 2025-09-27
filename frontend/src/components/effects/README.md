# MagicCircle 3D Effect Component

## 필요한 패키지 설치

```bash
npm install three @react-three/fiber @react-three/drei
npm install --save-dev @types/three
```

## Vite 설정 (vite.config.ts)

Shader 파일을 raw string으로 import하기 위해 다음 설정을 추가하세요:

```typescript
export default defineConfig({
  // ... 기존 설정
  assetsInclude: ['**/*.glsl']
})
```

## 사용법

```tsx
import { MagicCircle } from './components/effects/MagicCircle';
import { MagicCircleScene } from './components/effects/MagicCircleScene';

// 직접 Three.js 씬에서 사용
<Canvas>
  <MagicCircle
    position={[0, 0, 0]}
    scale={1}
    color="#9333ea"
    intensity={1.0}
  />
</Canvas>

// 래퍼 컴포넌트로 사용
<MagicCircleScene
  isVisible={true}
  color="#9333ea"
  intensity={0.8}
  className="absolute inset-0"
/>
```

## 기능

1. **바닥 마법진**: 투명 PNG 텍스처로 마법진 문양을 Canvas로 동적 생성
2. **Shader 효과**: Glow(발광)와 Pulse(맥동) 효과
3. **AdditiveBlending**: 빛이 퍼져나오는 느낌
4. **파티클 시스템**: 위쪽으로 떠오르는 500개의 파티클
5. **리소스 관리**: 컴포넌트 언마운트 시 자동 dispose
6. **재사용 가능**: React 컴포넌트로 어디서든 사용 가능

## 커스터마이징

- `color`: 마법진과 파티클 색상
- `intensity`: 전체적인 밝기 강도
- `scale`: 마법진 크기
- `position`: 3D 공간에서의 위치