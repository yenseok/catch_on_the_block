import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const GLBViewer = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  const [animations, setAnimations] = useState<THREE.AnimationClip[]>([]);
  const [currentAnimation, setCurrentAnimation] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const modelRef = useRef<THREE.Object3D | null>(null);
  const walkingRef = useRef<{ isWalking: boolean; stopWalking: () => void } | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(5, 5, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    mountRef.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;

    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();

      if (mixerRef.current) {
        const delta = clockRef.current.getDelta();
        mixerRef.current.update(delta);
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
      setSelectedFile(file);
      loadGLBFile(file);
    } else {
      setError('GLB 또는 GLTF 파일을 선택해주세요.');
    }
  };

  const loadGLBFile = async (file: File) => {
    if (!sceneRef.current) return;

    setLoading(true);
    setError(null);

    try {
      const loader = new GLTFLoader();
      const url = URL.createObjectURL(file);

      const gltf = await loader.loadAsync(url);

      sceneRef.current.children = sceneRef.current.children.filter(
        child => child.type === 'AmbientLight' || child.type === 'DirectionalLight'
      );

      const model = gltf.scene;
      modelRef.current = model;

      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());

      model.position.sub(center);

      const maxDimension = Math.max(size.x, size.y, size.z);
      const scale = 2 / maxDimension;
      model.scale.setScalar(scale);

      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      sceneRef.current.add(model);

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(model);
        mixerRef.current = mixer;
        setAnimations(gltf.animations);

        // 자동 재생하지 않고 첫 번째 애니메이션만 설정
        if (gltf.animations[0]) {
          setCurrentAnimation(gltf.animations[0].name || 'Animation 1');
          setIsPlaying(false); // 자동 재생 비활성화
        }
      } else {
        setAnimations([]);
        setCurrentAnimation(null);
        setIsPlaying(false);
      }
      URL.revokeObjectURL(url);

      console.log('GLB 파일 로드 완료:', {
        fileName: file.name,
        fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
        boundingBox: size,
        animations: gltf.animations?.length || 0
      });

    } catch (err) {
      console.error('GLB 파일 로드 실패:', err);
      setError('GLB 파일을 로드하는데 실패했습니다: ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const playAnimation = (animationName: string) => {
    if (!mixerRef.current || !modelRef.current) return;

    mixerRef.current.stopAllAction();

    const clip = animations.find(anim => anim.name === animationName);
    if (clip) {
      const action = mixerRef.current.clipAction(clip);
      action.reset();
      action.play();
      setCurrentAnimation(animationName);
      setIsPlaying(true);
    }
  };

  const togglePlayback = () => {
    if (!mixerRef.current) return;

    if (isPlaying) {
      mixerRef.current.stopAllAction();
      setIsPlaying(false);
    } else if (currentAnimation) {
      const clip = animations.find(anim => anim.name === currentAnimation);
      if (clip) {
        const action = mixerRef.current.clipAction(clip);
        action.play();
        setIsPlaying(true);
      }
    }
  };

  const makeWolfWalk = () => {
    if (!modelRef.current) return;

    // 이미 걷고 있다면 정지
    if (walkingRef.current?.isWalking) {
      walkingRef.current.stopWalking();
      console.log('늑대 걷기 정지');
      return;
    }

    console.log('=== 업로드된 캐릭터 객체만 찾아서 이동 ===');

    // SkinnedMesh 객체들 찾기 (애니메이션이 적용되는 캐릭터 객체)
    const skinnedMeshes: THREE.SkinnedMesh[] = [];
    const groundObjects: THREE.Mesh[] = [];

    modelRef.current.traverse((child) => {
      if (child instanceof THREE.SkinnedMesh) {
        skinnedMeshes.push(child);
        console.log('SkinnedMesh 발견:', child.name || 'unnamed');
      } else if (child instanceof THREE.Mesh) {
        // 바닥/지형 객체 구분 (이름이나 크기로 판단)
        const bbox = new THREE.Box3().setFromObject(child);
        const size = bbox.getSize(new THREE.Vector3());

        if (child.name.toLowerCase().includes('plane') ||
            child.name.toLowerCase().includes('ground') ||
            child.name.toLowerCase().includes('floor') ||
            (size.y < 0.1 && (size.x > 5 || size.z > 5))) { // 얇고 넓은 객체는 바닥으로 간주
          groundObjects.push(child);
          console.log('바닥 객체 발견:', child.name || 'unnamed', 'size:', size);
        }
      }
    });

    // SkinnedMesh들만을 포함하는 가장 작은 공통 부모 찾기
    let targetObject: THREE.Object3D | null = null;

    if (skinnedMeshes.length > 0) {
      // SkinnedMesh들의 가장 가까운 공통 부모 찾기
      let commonParent = skinnedMeshes[0].parent;

      while (commonParent && commonParent !== modelRef.current) {
        // 이 부모가 모든 SkinnedMesh를 포함하고, 바닥 객체는 포함하지 않는지 확인
        let containsAllSkinned = true;
        let containsGround = false;

        skinnedMeshes.forEach(mesh => {
          let found = false;
          commonParent!.traverse(child => {
            if (child === mesh) found = true;
          });
          if (!found) containsAllSkinned = false;
        });

        groundObjects.forEach(ground => {
          commonParent!.traverse(child => {
            if (child === ground) containsGround = true;
          });
        });

        if (containsAllSkinned && !containsGround) {
          targetObject = commonParent;
          break;
        }

        commonParent = commonParent.parent;
      }

      // 적절한 부모를 찾지 못했다면, SkinnedMesh 자체를 그룹으로 만들어서 이동
      if (!targetObject && skinnedMeshes.length === 1) {
        targetObject = skinnedMeshes[0];
      }
    }

    if (!targetObject) {
      console.log('이동할 캐릭터 객체를 찾을 수 없습니다.');
      return;
    }

    console.log('이동시킬 객체:', (targetObject as any).name || 'unnamed', targetObject.type);
    console.log('초기 위치:', targetObject.position);

    // 걷는 경로 정의
    const walkPoints = [
      new THREE.Vector3(-2, 0, -2),
      new THREE.Vector3(2, 0, -2),
      new THREE.Vector3(2, 0, 2),
      new THREE.Vector3(-2, 0, 2),
      new THREE.Vector3(-2, 0, -2)
    ];

    let currentTargetIndex = 0;
    let isWalking = true;
    let animationId: number;
    const speed = 1.5;
    const arriveEpsilon = 0.2;

    const originalPosition = targetObject.position.clone();
    const tempVector = new THREE.Vector3();

    const stopWalking = () => {
      isWalking = false;
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      walkingRef.current = null;
      console.log('걷기 완전 정지');
    };

    const walkLoop = () => {
      if (!isWalking) return;

      const targetPoint = walkPoints[currentTargetIndex];
      const absoluteTarget = originalPosition.clone().add(targetPoint);

      // 현재 위치에서 목표까지의 벡터
      tempVector.copy(absoluteTarget).sub(targetObject.position);
      const distanceToTarget = tempVector.length();

      if (distanceToTarget <= arriveEpsilon) {
        // 목표 도착, 다음 목표로
        currentTargetIndex = (currentTargetIndex + 1) % walkPoints.length;
        console.log(`목표 ${currentTargetIndex} 도착, 다음 목표로 이동`);
      } else {
        // 목표를 향해 이동
        const deltaTime = 1 / 60;
        const moveDistance = speed * deltaTime;

        // 이동 방향 정규화
        const moveDirection = tempVector.normalize();
        const actualMoveDistance = Math.min(moveDistance, distanceToTarget);

        // 직접적인 위치 변경
        targetObject.position.x += moveDirection.x * actualMoveDistance;
        targetObject.position.z += moveDirection.z * actualMoveDistance;

        // 이동 방향을 바라보도록 회전
        if (moveDirection.length() > 0) {
          const lookAtTarget = targetObject.position.clone().add(moveDirection);
          targetObject.lookAt(lookAtTarget.x, targetObject.position.y, lookAtTarget.z);
        }

        // 실시간 위치 로깅
        if (Math.floor(Date.now() / 100) % 5 === 0) {
          console.log(`${(targetObject as any).name || 'unnamed'} 위치: X=${targetObject.position.x.toFixed(2)}, Z=${targetObject.position.z.toFixed(2)}`);
        }
      }

      animationId = requestAnimationFrame(walkLoop);
    };

    walkingRef.current = { isWalking: true, stopWalking };

    console.log('늑대 이동 시작!');
    walkLoop();
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <div
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          zIndex: 1000,
          background: 'rgba(255, 255, 255, 0.9)',
          padding: '15px',
          borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        }}
      >
        <h3 style={{ margin: '0 0 10px 0' }}>GLB 파일 테스터</h3>
        <input
          type="file"
          accept=".glb,.gltf"
          onChange={handleFileSelect}
          style={{ marginBottom: '10px' }}
        />
        {selectedFile && (
          <p style={{ margin: '5px 0', fontSize: '14px' }}>
            선택된 파일: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
        {loading && <p style={{ color: '#007bff' }}>로딩 중...</p>}
        {error && <p style={{ color: '#dc3545', fontSize: '14px' }}>{error}</p>}

        {animations.length > 0 && (
          <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>늑대 제어</h4>
            <div style={{ marginBottom: '10px' }}>
              <button
                onClick={() => {
                  if (!walkingRef.current?.isWalking) {
                    // 걷기 애니메이션 재생 + 이동 시작
                    if (mixerRef.current && currentAnimation) {
                      const clip = animations.find(anim => anim.name === currentAnimation);
                      if (clip) {
                        mixerRef.current.stopAllAction();
                        const action = mixerRef.current.clipAction(clip);
                        action.reset().play();
                        setIsPlaying(true);
                      }
                    }
                    makeWolfWalk();
                  }
                }}
                disabled={walkingRef.current?.isWalking}
                style={{
                  padding: '8px 15px',
                  marginRight: '10px',
                  backgroundColor: walkingRef.current?.isWalking ? '#6c757d' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: walkingRef.current?.isWalking ? 'not-allowed' : 'pointer',
                  fontSize: '14px'
                }}
              >
                걷기
              </button>
              <button
                onClick={() => {
                  // 이동 정지
                  if (walkingRef.current?.isWalking) {
                    walkingRef.current.stopWalking();
                  }
                  // 애니메이션 정지
                  if (mixerRef.current) {
                    mixerRef.current.stopAllAction();
                    setIsPlaying(false);
                  }
                }}
                disabled={!walkingRef.current?.isWalking && !isPlaying}
                style={{
                  padding: '8px 15px',
                  backgroundColor: (!walkingRef.current?.isWalking && !isPlaying) ? '#6c757d' : '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: (!walkingRef.current?.isWalking && !isPlaying) ? 'not-allowed' : 'pointer',
                  fontSize: '14px'
                }}
              >
                정지
              </button>
            </div>
          </div>
        )}

        <div style={{ fontSize: '12px', color: '#666', marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
          <p>조작법:</p>
          <p>• 마우스 드래그: 회전</p>
          <p>• 휠: 확대/축소</p>
          <p>• 우클릭 드래그: 이동</p>
        </div>
      </div>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

export default GLBViewer;