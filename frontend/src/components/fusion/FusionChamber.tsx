// src/components/fusion/FusionChamber.tsx
// Keypoint guide (15 points) — legs + spine order matches EXPORT_NAME_GUIDE
type KeypointDef = { id: number; label: string };

const KEYPOINTS_GUIDE: KeypointDef[] = [
  // Front Left (FL)
  { id: 1,  label: 'Left Shoulder' },   // FL1
  { id: 2,  label: 'Left Elbow' },      // FL2
  { id: 3,  label: 'Left Front Paw' },  // FL3
  // Front Right (FR)
  { id: 4,  label: 'Right Shoulder' },  // FR1
  { id: 5,  label: 'Right Elbow' },     // FR2
  { id: 6,  label: 'Right Front Paw' }, // FR3
  // Back Left (BL)
  { id: 7,  label: 'Left Hip' },        // BL1
  { id: 8,  label: 'Left Knee' },       // BL2
  { id: 9,  label: 'Left Back Paw' },   // BL3
  // Back Right (BR)
  { id: 10, label: 'Right Hip' },       // BR1
  { id: 11, label: 'Right Knee' },      // BR2
  { id: 12, label: 'Right Back Paw' },  // BR3
  // Spine (S)
  { id: 13, label: 'Root of Tail' },    // S1
  { id: 14, label: 'Neck' },            // S2
  { id: 15, label: 'Eye Midpoint' },    // S3 (midpoint of both eyes)
];

// New export naming for JSON schema (legs + spine)
// FL/FR/BL/BR = Front/Back Left/Right, 1: shoulder, 2: elbow (knee for back), 3: paw
// S1: root of tail, S2: neck, S3: midpoint of both eyes
const EXPORT_NAME_GUIDE: string[] = [
  'FL1','FL2','FL3',
  'FR1','FR2','FR3',
  'BL1','BL2','BL3',
  'BR1','BR2','BR3',
  'S1','S2','S3'
];

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
const APPLY_NORMALIZE = true;
const SAFE_MODE = false; // TransformControls 활성화
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { useFusionStore, type JointMarker, type SlotId } from '../../stores/fusionStore';
import { normalizeGLB } from '../../utils/normalizeGLB';
import { fusionApi } from '../../api/fusionApi';

// Type declaration for window.gc
declare global {
  interface Window {
    gc?: () => void;
  }
}

export const FusionChamber: React.FC = () => {
  const { specimens, clearSpecimen, openResultModal, jobId, fusionStatus, setGLB } = useFusionStore();
  const mountRef = useRef<HTMLDivElement>(null);

  console.log('FusionChamber - Component rendered, specimens:', specimens);
  if (SAFE_MODE) console.warn('FusionChamber - SAFE_MODE is ON (rollback path)');
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orbitControlsRef = useRef<OrbitControls | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);
  const raycasterRef = useRef<THREE.Raycaster | null>(null);
  const mouseRef = useRef<THREE.Vector2 | null>(null);
  const initializedRef = useRef<boolean>(false);
  const contextHandlersRef = useRef<{ lost?: EventListener; restored?: EventListener }>({});

  // Wrapper handlers bound in setupScene so we can remove them on cleanup
  const handleCanvasPointerDown = useRef<((e: PointerEvent) => void) | null>(null);
  const handleCanvasPointerUp   = useRef<(() => void) | null>(null);

  const [markers, setMarkers] = useState<JointMarker[]>([]);
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  // [SEQUENTIAL-RIG-START] active slot + post-export flag
  const [activeSlot, setActiveSlot] = useState<SlotId>('left');
  const [postExportPendingSwitch, setPostExportPendingSwitch] = useState(false);
  // [SEQUENTIAL-RIG-END]
  const [isSendingKeypoints, setIsSendingKeypoints] = useState(false);
  const [keypointError, setKeypointError] = useState<string | null>(null);
  // Track saved JSON existence (기존 키포인트 워크플로우용)
  const [hasSavedL, setHasSavedL] = useState<boolean>(false);
  const [hasSavedR, setHasSavedR] = useState<boolean>(false);
  // NOTE: GLB1 폴링 재적용 방지 가드
  const lastAppliedStatusRef = useRef<string | null>(null);

  // Sync saved JSON flags from localStorage
  const syncSavedFlags = useCallback(() => {
    try {
      const L = localStorage.getItem('fusion_markers_left');
      const R = localStorage.getItem('fusion_markers_right');
      setHasSavedL(!!L);
      setHasSavedR(!!R);
    } catch {
      setHasSavedL(false);
      setHasSavedR(false);
    }
  }, []);

  // Effect: Sync hasSavedL/hasSavedR from localStorage on mount and storage events
  useEffect(() => {
    syncSavedFlags();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === 'fusion_markers_left' || e.key === 'fusion_markers_right') {
        syncSavedFlags();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [syncSavedFlags]);
  // NOTE: 사용하지 않는 getCurrentKeypoint 함수 제거됨
  // Create a camera-facing number label (gradient emerald style)
  const createNumberSprite = (num: number) => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    // background transparent
    ctx.clearRect(0, 0, size, size);
    // ==== Layer 1: base radial gradient (darker bottom-right) ====
    const base = ctx.createRadialGradient(size*0.35, size*0.35, size*0.05, size*0.55, size*0.55, size*0.48);
    base.addColorStop(0, '#3ee6b0');   // lighter emerald
    base.addColorStop(1, '#064e3b');   // deep emerald
    ctx.beginPath();
    ctx.arc(size/2, size/2, size*0.46, 0, Math.PI*2);
    ctx.fillStyle = base;
    ctx.fill();

    // ==== Layer 2: inner shadow ring ====
    const ring = ctx.createRadialGradient(size/2, size/2, size*0.2, size/2, size/2, size*0.46);
    ring.addColorStop(0, 'rgba(0,0,0,0)');
    ring.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.beginPath();
    ctx.arc(size/2, size/2, size*0.46, 0, Math.PI*2);
    ctx.fillStyle = ring;
    ctx.fill();

    // ==== Layer 3: specular highlight (top-left) ====
    const highlight = ctx.createRadialGradient(size*0.38, size*0.34, 0, size*0.38, size*0.34, size*0.18);
    highlight.addColorStop(0, 'rgba(255,255,255,0.9)');
    highlight.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(size*0.38, size*0.34, size*0.18, 0, Math.PI*2);
    ctx.fillStyle = highlight;
    ctx.fill();

    // ==== Layer 5: number ====
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.floor(size*0.48)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 5;
    ctx.fillText(String(num), size/2, size/2);
    ctx.shadowBlur = 0;

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(0.11, 0.11, 0.11); // world units
    sprite.renderOrder = 10001;
    return sprite;
  };

  const loadedModelsRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const markerObjectsRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const markerSeqRef = useRef(0);

  // Depth control (last created marker)
  const lastMarkerIdRef = useRef<string | null>(null);
  const [depthValue, setDepthValue] = useState(0);

  // Helpers to work with loaded model roots
  const getLoadedModelRoots = useCallback((): THREE.Object3D[] => {
    return Array.from(loadedModelsRef.current.values());
  }, []);

  // [SEQUENTIAL-RIG-START] helpers for active-slot visibility and camera framing
  const applyActiveVisibility = useCallback(() => {
    const leftObj = loadedModelsRef.current.get('left');
    const rightObj = loadedModelsRef.current.get('right');
    if (leftObj) leftObj.visible = (activeSlot === 'left');
    if (rightObj) rightObj.visible = (activeSlot === 'right');
    sceneRef.current?.updateMatrixWorld(true);
  }, [activeSlot]);

  const focusActiveModel = useCallback(() => {
    const obj = loadedModelsRef.current.get(activeSlot);
    if (!obj || !cameraRef.current || !orbitControlsRef.current) return;
    const cam = cameraRef.current;
    const controls = orbitControlsRef.current;

    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxSize = Math.max(size.x, size.y, size.z);
    const fov = (cam.fov * Math.PI) / 180;
    const dist = (maxSize / 2) / Math.tan(fov / 2);

    cam.position.copy(center.clone().add(new THREE.Vector3(0, size.y * 0.2, dist * 1.25)));
    cam.near = Math.max(0.01, dist / 100);
    cam.far = Math.max(cam.far, dist * 50);
    cam.updateProjectionMatrix();
    controls.target.copy(center);
    controls.update();
  }, [activeSlot]);
  // [SEQUENTIAL-RIG-END]

  // NOTE: 사용하지 않는 getSceneBounds 함수 제거됨

  // Helper: update React state marker position from a THREE.Object3D
  const syncSelectedMarkerPosition = useCallback(() => {
    if (!selectedMarker) return;
    const obj = transformControlsRef.current?.object as THREE.Object3D | undefined;
    if (!obj) return;
    setMarkers(prev => prev.map(m => m.id === selectedMarker ? ({ ...m, pos: [obj.position.x, obj.position.y, obj.position.z] }) : m));
  }, [selectedMarker]);

  // --- Orientation helpers: prefer quadruped posture (low Y), ground to Y=0 ---
  const ensureUprightAndGround = (object: THREE.Object3D) => {
    // Try common X-rotation candidates; pick one that is "most horizontal":
    // Maximize X*Z footprint while minimizing Y height.
    const original = object.rotation.clone();
    const xCands = [0, Math.PI / 2, -Math.PI / 2, Math.PI];
    let bestRx = 0;
    let bestScore = -Infinity;
    const box = new THREE.Box3();
    const size = new THREE.Vector3();

    for (const rx of xCands) {
      object.rotation.copy(original);
      object.rotation.x += rx;
      object.updateWorldMatrix(true, true);
      box.setFromObject(object);
      box.getSize(size);
      // Score: prefer wide/long footprint (x*z) and penalize height (y)
      const score = (size.x * size.z) - 2.5 * size.y;
      if (score > bestScore) {
        bestScore = score;
        bestRx = rx;
      }
    }

    // Apply the best candidate
    object.rotation.copy(original);
    object.rotation.x += bestRx;
    object.updateWorldMatrix(true, true);

    // Ground to Y=0
    box.setFromObject(object);
    const minY = box.min.y;
    if (isFinite(minY)) {
      object.position.y -= minY;
      object.updateWorldMatrix(true, true);
    }
  };

  const alignYawFacingCamera = (object: THREE.Object3D) => {
    // Snap yaw to 0/±90/180. Keep model roll level (z=0) to avoid "tilted head" into ground.
    const original = object.rotation.clone();
    const yawCands = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    let bestEuler = new THREE.Euler().copy(original);
    let bestScore = -Infinity;
    const box = new THREE.Box3();
    const size = new THREE.Vector3();

    for (const ry of yawCands) {
      object.rotation.set(original.x, original.y + ry, 0); // zero roll
      object.updateWorldMatrix(true, true);
      box.setFromObject(object);
      box.getSize(size);
      // Prefer deeper Z than X (face camera at +Z), keep width narrower than depth
      const score = (size.z - 0.25 * size.x);
      if (score > bestScore) {
        bestScore = score;
        bestEuler.set(object.rotation.x, object.rotation.y, 0);
      }
    }
    object.rotation.copy(bestEuler);
    object.updateWorldMatrix(true, true);
  };

  // Setup Three.js scene
  const setupScene = useCallback(() => {
    if (!mountRef.current) {
      console.warn('FusionChamber - mountRef not available');
      return;
    }
    // Wait until mount has a real size; otherwise Three will create a 0x0 canvas and nothing will be visible
    const rect0 = mountRef.current.getBoundingClientRect();
    if (rect0.width < 20 || rect0.height < 20) {
      console.warn('FusionChamber - mount size too small, deferring init:', rect0);
      setTimeout(() => {
        if (!initializedRef.current) setupScene();
      }, 100);
      return;
    }
    if (initializedRef.current && sceneRef.current && rendererRef.current) {
      if (mountRef.current && !mountRef.current.contains(rendererRef.current.domElement)) {
        mountRef.current.appendChild(rendererRef.current.domElement);
        console.warn('FusionChamber - Renderer canvas was missing; re-attached to mount.');
      } else {
        console.warn('FusionChamber - setupScene aborted (already initialized)');
      }
      return;
    }

    const { width, height } = mountRef.current.getBoundingClientRect();

    console.log('FusionChamber - Setting up scene with dimensions:', { width, height });

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x444444);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(0, 5, 15);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x0b1220, 1);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.outline = 'none';
    (renderer.domElement as HTMLCanvasElement).tabIndex = 0;
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    rendererRef.current = renderer;

    // Mount
    mountRef.current.appendChild(renderer.domElement);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.top = '0';
    renderer.domElement.style.left = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '10'; // UI 오버레이가 위로 오도록 낮춤

    // ---- Context loss / restore ----
    const onContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('FusionChamber - WebGL context LOST, attempting recovery...');
      try {
        if (rendererRef.current && mountRef.current?.contains(rendererRef.current.domElement)) {
          mountRef.current.removeChild(rendererRef.current.domElement);
        }
        rendererRef.current?.dispose();
      } catch {}
      initializedRef.current = false;
      setTimeout(() => {
        if (mountRef.current) {
          console.warn('FusionChamber - Reinitializing renderer after context loss');
          setupScene();
          const { specimens } = useFusionStore.getState();
          Object.entries(specimens).forEach(([slotId, specimen]) => {
            if (specimen.status === 'ready' && specimen.glbUrl) {
              if (!sceneRef.current || !rendererRef.current) return;
              if (!loadedModelsRef.current.has(slotId)) {
                loadModel(specimen.glbUrl!, slotId);
              }
            }
          });
        }
      }, 50);
    };

    const onContextRestored = () => {
      console.warn('FusionChamber - WebGL context RESTORED');
    };

    contextHandlersRef.current = {
      lost: onContextLost as EventListener,
      restored: onContextRestored as EventListener,
    };
    renderer.domElement.addEventListener('webglcontextlost', contextHandlersRef.current.lost!);
    renderer.domElement.addEventListener('webglcontextrestored', contextHandlersRef.current.restored!);

    // Controls
    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.05;
    orbitControls.minDistance = 2;
    orbitControls.maxDistance = 20;
    orbitControls.target.set(0, 1, 0);
    orbitControlsRef.current = orbitControls;

    if (!SAFE_MODE) {
      const transformControls = new TransformControls(camera, renderer.domElement);
      transformControls.setMode('translate');
      transformControls.setSpace('world');
      transformControls.showX = true;
      transformControls.showY = true;
      transformControls.showZ = true;
      transformControls.size = 0.9;
      transformControls.enabled = true;

      transformControls.addEventListener('mouseDown', () => {
        if (orbitControls) orbitControls.enabled = false;
      });
      transformControls.addEventListener('mouseUp', () => {
        if (orbitControls) orbitControls.enabled = true;
        syncSelectedMarkerPosition();
      });
      transformControls.addEventListener('objectChange', () => {
        syncSelectedMarkerPosition();
      });
      transformControls.addEventListener('dragging-changed', (e: any) => {
        orbitControls.enabled = !e.value;
      });
      transformControlsRef.current = transformControls;

      try {
        scene.add(transformControls as unknown as THREE.Object3D);
        console.log('FusionChamber - TransformControls added successfully');
      } catch (err) {
        console.warn('FusionChamber - TransformControls attach skipped:', err);
      }
    } else {
      console.warn('FusionChamber - SAFE_MODE enabled: skipping TransformControls');
      transformControlsRef.current = null;
    }

    // Raycaster
    const raycaster = new THREE.Raycaster();
    raycaster.near = 0.1;
    raycaster.far = 1000;
    raycaster.params.Mesh = { threshold: 0.1 };
    raycaster.params.Line = { threshold: 0.1 };
    raycaster.params.Points = { threshold: 0.1 };
    raycasterRef.current = raycaster;
    mouseRef.current = new THREE.Vector2();

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    const frontLight = new THREE.DirectionalLight(0xffffff, 0.5);
    frontLight.position.set(0, 5, 10);
    scene.add(frontLight);

    const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
    backLight.position.set(0, 5, -10);
    scene.add(backLight);

    // Grid helper (not pickable)
    const gridHelper = new THREE.GridHelper(10, 20, 0x22c55e, 0x1e293b);
    (gridHelper.material as any).transparent = true;
    (gridHelper.material as any).opacity = 0.3;
    (gridHelper as any).raycast = () => {};
    scene.add(gridHelper);

    // Prevent OrbitControls from moving when placing markers with Shift
    handleCanvasPointerDown.current = (e: PointerEvent) => {
      if (e.shiftKey && e.button === 0) {
        e.preventDefault();
        e.stopPropagation();
        if (orbitControls) orbitControls.enabled = false;

        if (!raycasterRef.current || !mouseRef.current || !cameraRef.current) return;
        const canvas = renderer.domElement;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);

        const pickTargets: THREE.Object3D[] = [];
        getLoadedModelRoots().forEach(r =>
          r.traverse(child => {
            const anyChild = child as any;
            if (anyChild?.isMesh || anyChild?.isSkinnedMesh || anyChild?.isPoints || anyChild?.isLine || child.type === 'Mesh' || child.type === 'SkinnedMesh') {
              if (anyChild.geometry && anyChild.geometry.attributes && anyChild.geometry.attributes.position) {
                pickTargets.push(child);
                console.log(`FusionChamber - Adding pickTarget: ${child.type} "${child.name}"`);
              }
            }
          })
        );

        console.log(`FusionChamber - Total pick targets found: ${pickTargets.length}`);
        const hits = raycasterRef.current.intersectObjects(pickTargets, true);
        if (hits[0]) {
          const hit = hits[0];
          const hitPoint = hit.point.clone();
          let worldNormal: THREE.Vector3 | undefined;
          if (hit.face) {
            const normalMatrix = new THREE.Matrix3().getNormalMatrix((hit.object as THREE.Object3D).matrixWorld);
            worldNormal = hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
          } else {
            worldNormal = raycasterRef.current.ray.direction.clone().normalize();
          }
          addMarker(hitPoint, worldNormal);
        }
        return;
      }
      if (orbitControls) orbitControls.enabled = true;
    };
    handleCanvasPointerUp.current = () => {
      if (orbitControls) orbitControls.enabled = true;
    };
    renderer.domElement.addEventListener('pointerdown', handleCanvasPointerDown.current);
    renderer.domElement.addEventListener('pointerup', handleCanvasPointerUp.current);
    renderer.domElement.addEventListener('pointerleave', handleCanvasPointerUp.current);
    // mouse fallback (some environments don't dispatch pointer events reliably)
    renderer.domElement.addEventListener('mousedown', handleCanvasPointerDown.current as any);
    renderer.domElement.addEventListener('mouseup', handleCanvasPointerUp.current as any);

    initializedRef.current = true;

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      orbitControls.update();
      if (scene && camera) {
        renderer.render(scene, camera);
      }
    };
    animate();

    console.log('FusionChamber - Animation loop started, renderer info:', {
      domElement: renderer.domElement,
      size: { width: renderer.domElement.width, height: renderer.domElement.height },
      sceneChildren: scene.children.length
    });

    console.log('FusionChamber - Scene setup complete');
    console.log('FusionChamber - Scene children count:', scene.children.length);
    console.log('FusionChamber - Renderer info:', renderer.info.memory, renderer.info.render);
    console.log('FusionChamber - Scene ref set:', !!sceneRef.current);

  }, []);

  // Load GLB model
  const loadModel = useCallback(async (glbUrl: string, slotId: string) => {
    console.log(`FusionChamber - loadModel called for ${slotId}, sceneRef available:`, !!sceneRef.current);

    if (!sceneRef.current) {
      console.warn(`FusionChamber - Scene not ready for loading ${slotId}, will retry in 100ms`);
      setTimeout(() => loadModel(glbUrl, slotId), 100);
      return;
    }

    if (loadedModelsRef.current.has(slotId)) {
      console.log(`FusionChamber - Model already loaded for ${slotId}`);
      return;
    }

    console.log(`FusionChamber - Starting to load model for ${slotId}:`, glbUrl);

    const loader = new GLTFLoader();

    try {
      console.log(`FusionChamber - Loading GLB for ${slotId}...`);
      const gltf = await loader.loadAsync(glbUrl);
      const model = gltf.scene;
      (model as any).userData = { ...(model as any).userData, sourceUrl: glbUrl };

      console.log(`FusionChamber - GLB loaded successfully for ${slotId}`, model);

      console.log('FusionChamber - Applying normalization for', slotId);
      normalizeGLB(model, { targetFootprint: 1.5, preferHeight: true });

      // ✅ 자세 보정: 눕지 않게 세우고(+X 후보), 카메라(+Z) 향하게 Yaw 스냅
      ensureUprightAndGround(model);
      alignYawFacingCamera(model);

      // 레이캐스팅 강화
      model.traverse((child: any) => {
        if (child.isMesh || child.isSkinnedMesh) {
          const mesh = child as THREE.Mesh;
          const touch = (m: any) => {
            if (!m || typeof m !== 'object') return;
            if ('side' in m) m.side = THREE.DoubleSide;
            if ('skinning' in m && (child as any).isSkinnedMesh) m.skinning = true;
            m.needsUpdate = true;
          };
          if (Array.isArray(mesh.material)) mesh.material.forEach(touch); else touch(mesh.material);
          mesh.frustumCulled = false;
          mesh.renderOrder = 0;

          if (mesh.geometry) {
            mesh.geometry.computeBoundingBox?.();
            mesh.geometry.computeBoundingSphere?.();
            mesh.geometry.computeVertexNormals?.();
            if (!mesh.geometry.index && mesh.geometry.attributes.position) {
              mesh.geometry.computeBoundingBox();
            }
          }

          mesh.visible = true;
          mesh.raycast = THREE.Mesh.prototype.raycast;

          console.log(`FusionChamber - Enhanced mesh for raycast: ${child.type} "${child.name}" (vertices: ${mesh.geometry?.attributes?.position?.count || 0})`);
        }
      });
      model.visible = true;
      model.frustumCulled = false;
      model.castShadow = true;
      model.receiveShadow = true;
      model.updateWorldMatrix(true, true);
      model.traverse((child: any) => {
        child.visible = true;
        child.frustumCulled = false;
      });

      // Add to scene
      if (sceneRef.current) {
        sceneRef.current.add(model);
        (model as any).userData = { ...(model as any).userData, sourceUrl: glbUrl };
        loadedModelsRef.current.set(slotId, model);
        console.log(`FusionChamber - Model added to scene for ${slotId}`);
        // [SEQUENTIAL-RIG] honor active slot visibility
        model.visible = (slotId === activeSlot);

        // Camera frame
        const fitToModel = (object: THREE.Object3D) => {
          if (!cameraRef.current || !orbitControlsRef.current) return;
          const cam = cameraRef.current;
          const controls = orbitControlsRef.current;

          const box = new THREE.Box3().setFromObject(object);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          console.log(`FusionChamber - Model bounds for ${slotId}:`, {
            boxMin: box.min.toArray(),
            boxMax: box.max.toArray(),
            center: center.toArray(),
            size: size.toArray()
          });

          const maxSize = Math.max(size.x, size.y, size.z);
          const fov = (cam.fov * Math.PI) / 180;
          const dist = (maxSize / 2) / Math.tan(fov / 2);

          cam.position.copy(center.clone().add(new THREE.Vector3(0, size.y * 0.2, dist * 1.25)));
          cam.near = Math.max(0.01, dist / 100);
          cam.far = Math.max(cam.far, dist * 50);
          cam.updateProjectionMatrix();

          controls.target.copy(center);
          controls.update();

          console.log(`FusionChamber - Camera framed for ${slotId}:`, {
            cameraPosition: cam.position.toArray(),
            controlsTarget: controls.target.toArray(),
          });
        };
        fitToModel(model);

        model.traverse((child) => {
          console.log(`FusionChamber - Model child:`, child.type, child.name, {
            visible: child.visible,
            position: child.position,
            scale: child.scale
          });
        });
      } else {
        console.error(`FusionChamber - Scene disappeared while loading ${slotId}`);
      }
    } catch (error) {
      console.error(`FusionChamber - Failed to load model for ${slotId}:`, error);
    }
  }, [activeSlot]);

  // Create marker
  const createMarkerGeometry = useCallback(() => {
    const geometry = new THREE.SphereGeometry(0.018, 20, 20);
    const material = new THREE.MeshBasicMaterial({
      color: 0xff4444, // Red for better visibility
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false,
    });
    return { geometry, material };
  }, []);

  const getNextMarkerName = useCallback(() => {
    const idx = markers.length;
    if (idx < KEYPOINTS_GUIDE.length) {
      const def = KEYPOINTS_GUIDE[idx];
      return `${def.id}. ${def.label}`;
    }
    return `Marker ${idx + 1}`;
  }, [markers.length]);

  // Add marker
  const addMarker = useCallback((position: THREE.Vector3, normal?: THREE.Vector3) => {
    // Limit to guide length
    if (markers.length >= KEYPOINTS_GUIDE.length) {
      console.warn('[FusionChamber] Maximum keypoints reached.');
      return;
    }
    if (!sceneRef.current) return;

    const markerId = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID()
      : `marker_${Date.now()}_${++markerSeqRef.current}`;
    const markerName = getNextMarkerName();

    const { geometry, material } = createMarkerGeometry();
    const markerMesh = new THREE.Mesh(geometry, material);
    markerMesh.position.copy(position);
    markerMesh.userData = { markerId, type: 'marker', base: position.clone(), normal: normal?.clone(), depth: 0 };
    markerMesh.frustumCulled = false;
    markerMesh.renderOrder = 10000;

    // Number label (use guide id if available, else running index)
    const idx = markers.length; // current index before pushing
    const nextDef = KEYPOINTS_GUIDE[idx];
    const displayNum = nextDef ? nextDef.id : (idx + 1);
    const numSprite = createNumberSprite(displayNum);
    // keep the label centered on the sphere
    numSprite.position.set(0, 0, 0.001); // slight offset to avoid z-fighting
    markerMesh.add(numSprite);
    // mark for cleanup
    (markerMesh as any).userData.numberSprite = numSprite;

    sceneRef.current.add(markerMesh);
    markerObjectsRef.current.set(markerId, markerMesh);
    setSelectedMarker(markerId);
    if (!SAFE_MODE && transformControlsRef.current) {
      transformControlsRef.current.attach(markerMesh);
      transformControlsRef.current.setMode('translate');
      transformControlsRef.current.setSpace('world');
      transformControlsRef.current.showX = true;
      transformControlsRef.current.showY = true;
      transformControlsRef.current.showZ = true;
    }

    const newMarker: JointMarker = {
      id: markerId,
      name: markerName,
      pos: [position.x, position.y, position.z]
    };

    setMarkers(prev => [...prev, newMarker]);
    lastMarkerIdRef.current = markerId;
    setDepthValue(0);
  }, [markers.length, createMarkerGeometry, getNextMarkerName]);

  // Adjust depth of the last placed marker along its stored normal
  const setLastMarkerDepth = useCallback((depth: number) => {
    const markerId = lastMarkerIdRef.current;
    if (!markerId) return;
    const markerMesh = markerObjectsRef.current.get(markerId);
    if (!markerMesh) return;

    const base: THREE.Vector3 | undefined = markerMesh.userData?.base;
    let normal: THREE.Vector3 | undefined = markerMesh.userData?.normal;

    if (!normal && cameraRef.current) {
      normal = cameraRef.current.getWorldDirection(new THREE.Vector3()).normalize();
    }
    if (!base || !normal) return;

    const newPos = base.clone().addScaledVector(normal, -depth);
    markerMesh.position.copy(newPos);
    markerMesh.userData.depth = depth;

    setMarkers(prev =>
      prev.map(m => m.id === markerId ? ({ ...m, pos: [newPos.x, newPos.y, newPos.z] }) : m)
    );
  }, [setMarkers]);

  // [ADDED] 깊이 슬라이더 값이 바뀔 때 마지막 마커 위치를 즉시 반영
  useEffect(() => {
    setLastMarkerDepth(depthValue);
  }, [depthValue, setLastMarkerDepth]);

  // Simplified: Click to select marker
  const handleClick = useCallback((event: MouseEvent) => {
    event.preventDefault();
    if (!raycasterRef.current || !mouseRef.current || !cameraRef.current || !rendererRef.current || !sceneRef.current) return;

    const canvas = rendererRef.current.domElement;
    const rect = canvas.getBoundingClientRect();
    mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);

    // pick markers first
    const markerMeshes = Array.from(markerObjectsRef.current.values());
    const markerHits = raycasterRef.current.intersectObjects(markerMeshes, true);
    if (markerHits.length > 0) {
      const picked = markerHits[0].object as THREE.Mesh;
      let pickedId: string | null = null;
      for (const [id, mesh] of markerObjectsRef.current.entries()) {
        if (mesh === picked || picked.parent === mesh) { pickedId = id; break; }
      }
      if (pickedId) {
        setSelectedMarker(pickedId);
        if (!SAFE_MODE) transformControlsRef.current?.attach(markerObjectsRef.current.get(pickedId)!);
        event.stopPropagation();
        return;
      }
    }
    return;
  }, []);

  // Helper to update the number on an existing marker sprite
  const updateMarkerNumberSprite = useCallback((mesh: THREE.Mesh, num: number) => {
    const old = (mesh as any).userData?.numberSprite as THREE.Sprite | undefined;
    if (old) {
      const mat = old.material as THREE.SpriteMaterial;
      if (mat.map) mat.map.dispose?.();
      mat.dispose?.();
      mesh.remove(old);
    }
    const sprite = createNumberSprite(num);
    sprite.position.set(0, 0, 0.001);
    mesh.add(sprite);
    (mesh as any).userData.numberSprite = sprite;
  }, []);

  // Remove marker
  const removeMarker = useCallback((markerId: string) => {
    const markerMesh = markerObjectsRef.current.get(markerId);
    if (markerMesh && sceneRef.current) {
      sceneRef.current.remove(markerMesh);
      markerObjectsRef.current.delete(markerId);
    }

    // dispose sprite resources if present
    const sprite: THREE.Sprite | undefined = (markerMesh as any)?.userData?.numberSprite;
    if (sprite) {
      const smat = sprite.material as THREE.SpriteMaterial;
      if (smat.map) smat.map.dispose?.();
      smat.dispose?.();
    }

    // update last marker pointer to the most recent remaining marker
    lastMarkerIdRef.current = null;
    if (markerObjectsRef.current.size > 0) {
      // find the last marker in the current React state order (will update in the setState callback below)
      // We will set it in the setMarkers callback.
    }

    setMarkers(prev => {
      const next = prev.filter(m => m.id !== markerId);
      lastMarkerIdRef.current = next.length ? next[next.length - 1].id : null;
      return next;
    });

    if (selectedMarker === markerId) {
      setSelectedMarker(null);
      if (transformControlsRef.current) {
        transformControlsRef.current.detach();
      }
    }
    // NOTE: 트랜스폼 컨트롤 정리 안정화
    if (transformControlsRef.current?.object === markerMesh) {
      transformControlsRef.current?.detach();
    }
    if (lastMarkerIdRef.current === markerId) {
      lastMarkerIdRef.current = null;
      setDepthValue(0);
    }
  }, [selectedMarker]);

  useEffect(() => {
    // Renumber all marker sprites to follow the guide order
    markers.forEach((m, i) => {
      const mesh = markerObjectsRef.current.get(m.id);
      if (mesh) {
        const def = KEYPOINTS_GUIDE[i];
        const num = def ? def.id : (i + 1);
        updateMarkerNumberSprite(mesh, num);
      }
    });
  }, [markers, updateMarkerNumberSprite]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // If we have markers, delete the most recently added one; otherwise, close the guide.
        if (lastMarkerIdRef.current) {
          const id = lastMarkerIdRef.current;
          removeMarker(id);
          // prevent interfering with TransformControls or other handlers
          e.preventDefault();
          e.stopPropagation();
        } else {
          setShowGuide(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [removeMarker]);

  // NOTE: 사용하지 않는 selectMarker 함수 제거됨

  // Keyboard nudge
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedMarker) return;
      const obj = transformControlsRef.current?.object as THREE.Object3D | undefined;
      if (!obj) return;
      const step = e.shiftKey ? 0.05 : 0.01;
      let moved = false;
      switch (e.key) {
        case 'ArrowLeft': obj.position.x -= step; moved = true; break;
        case 'ArrowRight': obj.position.x += step; moved = true; break;
        case 'ArrowUp': obj.position.z -= step; moved = true; break; // forward in -Z
        case 'ArrowDown': obj.position.z += step; moved = true; break;
        case 'w': case 'W': obj.position.y += step; moved = true; break;
        case 's': case 'S': obj.position.y -= step; moved = true; break;
        default: break;
      }
      if (moved) {
        syncSelectedMarkerPosition();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMarker, syncSelectedMarkerPosition]);

  // Helper: clear chamber
  const clearChamber = useCallback(() => {
    transformControlsRef.current?.detach();
    setSelectedMarker(null);

    loadedModelsRef.current.forEach((obj) => {
      sceneRef.current?.remove(obj);
      obj.traverse((c: any) => {
        if (c.geometry) c.geometry.dispose?.();
        if (c.material) {
          const mats = Array.isArray(c.material) ? c.material : [c.material];
          mats.forEach((m: any) => {
            if (m.map) m.map.dispose?.();
            if (m.dispose) m.dispose();
          });
        }
      });
    });
    loadedModelsRef.current.clear();

    markerObjectsRef.current.forEach((mesh) => {
      sceneRef.current?.remove(mesh);
      mesh.geometry?.dispose?.();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m: any) => m.dispose?.());
      } else {
        (mesh.material as any)?.dispose?.();
      }
    });
    markerObjectsRef.current.clear();
    setMarkers([]);

    lastMarkerIdRef.current = null;
    setDepthValue(0);
  }, []);

  // [SEQUENTIAL-RIG] clear markers only (keep loaded models)
  const clearMarkersOnly = useCallback(() => {
    transformControlsRef.current?.detach();
    setSelectedMarker(null);

    markerObjectsRef.current.forEach((mesh) => {
      sceneRef.current?.remove(mesh);
      mesh.geometry?.dispose?.();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m: any) => m.dispose?.());
      } else {
        (mesh.material as any)?.dispose?.();
      }
    });
    markerObjectsRef.current.clear();
    setMarkers([]);
    lastMarkerIdRef.current = null;
    setDepthValue(0);
  }, []);

  // NOTE: Export 후 현재 슬롯 GLB 제거 (다음 객체 준비용)
  const clearCurrentSlotModel = useCallback(() => {
    const currentModel = loadedModelsRef.current.get(activeSlot);
    if (currentModel && sceneRef.current) {
      console.log(`[FusionChamber] Removing ${activeSlot} model after export`);
      sceneRef.current.remove(currentModel);
      currentModel.traverse((c: any) => {
        if (c.geometry) c.geometry.dispose?.();
        if (c.material) {
          const mats = Array.isArray(c.material) ? c.material : [c.material];
          mats.forEach((m: any) => {
            if (m.map) m.map.dispose?.();
            if (m.dispose) m.dispose();
          });
        }
      });
      loadedModelsRef.current.delete(activeSlot);
    }
  }, [activeSlot]);

// Export markers to localStorage in new array schema (per active slot)
const exportMarkers = useCallback(() => {
  // 최소 15개 찍혔는지 확인
  if (markers.length < 15) {
    const msg = `키포인트는 최소 ${EXPORT_NAME_GUIDE.length}개 필요합니다. (현재 ${markers.length}개)`;
    setKeypointError(msg);
    console.warn('[FusionChamber] Export blocked:', msg);
    return;
  }

  // ✅ markers가 17개까지 찍혀도 앞의 15개만 export
  const capped = markers.slice(0, 15);
  const exportArray = capped.map((m, i) => ({
    name: EXPORT_NAME_GUIDE[i],
    x: m.pos[0],
    y: m.pos[1],
    z: m.pos[2],
  }));

  const storageKey = activeSlot === 'left' ? 'fusion_markers_left' : 'fusion_markers_right';
  try {
    localStorage.setItem(storageKey, JSON.stringify(exportArray));
    if (storageKey === 'fusion_markers_left') setHasSavedL(true);
    if (storageKey === 'fusion_markers_right') setHasSavedR(true);
    console.log(`[FusionChamber] Saved STRICT 15-point array to ${storageKey}:`, exportArray);

    // NEXT OBJECT 단계 준비 - 마커 제거 + 현재 모델 제거
    clearMarkersOnly();
    clearCurrentSlotModel();
    setPostExportPendingSwitch(true);
    setKeypointError(null);
  } catch (e) {
    const msg = '로컬 저장소에 키포인트를 저장하지 못했습니다.';
    setKeypointError(msg);
    console.warn('[FusionChamber] Failed to save markers to localStorage:', e);
  }
}, [markers, activeSlot, clearMarkersOnly, clearCurrentSlotModel]);

  // Helper: Convert Three.js coords to Blender coords (x,y,z) -> (x,z,y)
  const threeToBlender = useCallback((p: [number, number, number]): [number, number, number] => {
    return [p[0], p[2], p[1]];
  }, []);

  // Helper: Convert base64 (GLB) to ObjectURL
  const base64ToGlbUrl = useCallback((base64: string): string => {
    const byteChars = atob(base64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'model/gltf-binary' });
    return URL.createObjectURL(blob);
  }, []);

  // [SEQUENTIAL-RIG] switch to next object (toggle active slot if available)
  const handleNextObject = useCallback(() => {
    const nextSlot: SlotId = activeSlot === 'left' ? 'right' : 'left';
    // Only switch if that model is actually loaded/ready
    if (specimens[nextSlot].status === 'ready' && loadedModelsRef.current.has(nextSlot)) {
      setActiveSlot(nextSlot);
      setPostExportPendingSwitch(false);
      // Markers are already cleared; ready for next rig
    } else {
      // If the other side isn't ready, just keep flag true (button stays NEXT OBJECT)
      console.log('[FusionChamber] Next object not ready/loaded yet.');
    }
  }, [activeSlot, specimens]);

  // ✅ 현재 프레임을 PNG dataURL로 캡처
  const capturePreview = useCallback((): string | undefined => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    try {
      return renderer.domElement.toDataURL('image/png');
    } catch (e) {
      console.warn('FusionChamber: preview capture failed:', e);
      return;
    }
  }, []);

  // NOTE: 사용하지 않는 handleCombine 함수 제거됨 (handleCombineWithAPI 사용)

  // [GEMINI-FUSION] 새로운 Gemini 기반 fusion API 연동
  const handleGeminiFusion = useCallback(async () => {
    const leftSpecimen = specimens.left;
    const rightSpecimen = specimens.right;

    // 양쪽 이미지 URL이 있는지 확인
    if (!leftSpecimen.imageUrl || !rightSpecimen.imageUrl) {
      setKeypointError('Both LEFT and RIGHT images are required for fusion.');
      return;
    }

    setIsSendingKeypoints(true);
    setKeypointError(null);

    try {
      // 1) 이미지 URL을 Blob으로 가져오기
      const [leftResponse, rightResponse] = await Promise.all([
        fetch(leftSpecimen.imageUrl),
        fetch(rightSpecimen.imageUrl)
      ]);

      if (!leftResponse.ok || !rightResponse.ok) {
        throw new Error('Failed to fetch images for fusion');
      }

      const [leftBlob, rightBlob] = await Promise.all([
        leftResponse.blob(),
        rightResponse.blob()
      ]);

      // 2) FormData로 전송
      const formData = new FormData();
      formData.append('image1', leftBlob, 'image1.png');
      formData.append('image2', rightBlob, 'image2.png');

      // 3) Gemini fusion API 호출
      const response = await fetch('/api/inventory/fusion/gemini', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Gemini fusion failed: ${response.status} ${response.statusText}`);
      }

      // 4) 결과 GLB를 ObjectURL로 변환
      const glbBlob = await response.blob();
      const glbUrl = URL.createObjectURL(glbBlob);

      // 5) 결과를 챔버에 표시
      clearChamber(); // 기존 모델들 제거

      // 융합 결과 모델 로드
      setTimeout(() => {
        loadModel(glbUrl, 'fusion_result');
      }, 100);

      console.log('[FusionChamber] Gemini fusion completed successfully');
      setKeypointError(null);

    } catch (error) {
      console.error('Gemini fusion failed:', error);
      const errorMsg = error instanceof Error ? error.message : 'Fusion failed';
      setKeypointError(errorMsg);
    } finally {
      setIsSendingKeypoints(false);
    }
  }, [specimens, clearChamber, loadModel]);

  // [FUSION-INTEGRATION-3] React to backend fusionStatus changes (sequential: GLB1 → GLB2)
  useEffect(() => {
    const fetchAndApply = async () => {
      if (!jobId) return;
      // NOTE: 동일 fusionStatus 재적용 방지 가드
      if (lastAppliedStatusRef.current === fusionStatus) {
        console.log(`[FusionChamber][STATUS] Skipping re-application of same status: ${fusionStatus}`);
        return;
      }
      try {
        interface FusionStatusResponse {
          status: "PENDING" | "PROCESSING" | "GLB1_READY" | "GLB2_READY" | "WAITING_FOR_KEYPOINTS" | "PROCESSING_FUSION" | "COMPLETED" | "FAILED";
          glb1Base64?: string;
          glb2Base64?: string;
          result?: string; // fused FBX base64 (optional)
        }
        const res = (await fusionApi.getFusionStatus(jobId)) as FusionStatusResponse;

        // NOTE: ObjectURL 완전 차단 - 한번 로드되면 절대 재설정 안함
        const maybeSetLeft = (b64?: string) => {
          if (!b64) return;
          // 이미 로드되었으면 절대 재설정 안함
          if (loadedModelsRef.current.has('left')) {
            console.log('[FusionChamber][STATUS] Left model already loaded, BLOCKING setGLB');
            return;
          }
          const url = base64ToGlbUrl(b64);
          setGLB('left', url);
        };
        const maybeSetRight = (b64?: string) => {
          if (!b64) return;
          // 이미 로드되었으면 절대 재설정 안함
          if (loadedModelsRef.current.has('right')) {
            console.log('[FusionChamber][STATUS] Right model already loaded, BLOCKING setGLB');
            return;
          }
          const url = base64ToGlbUrl(b64);
          setGLB('right', url);
        };

        if (fusionStatus === 'GLB1_READY') {
          console.log('[FusionChamber][STATUS] GLB1_READY received');
          // NOTE: GLB1 완전 차단 - 한번만 로드
          if (!loadedModelsRef.current.has('left')) {
            // First model is ready → show ONLY the first model in the chamber.
            if (res?.glb1Base64) {
              console.log('[FusionChamber][STATUS] First-time applying left model from base64 payload');
              maybeSetLeft(res.glb1Base64);
            } else if (specimens.left?.glbUrl) {
              console.warn('[FusionChamber][STATUS] No glb1Base64 in response; falling back to specimens.left.glbUrl');
              if (!loadedModelsRef.current.has('left')) {
                setGLB('left', specimens.left.glbUrl);
              }
            } else {
              console.warn('[FusionChamber][STATUS] GLB1_READY but no payload and no specimens.left.glbUrl available yet');
            }
            // Ensure we are viewing the first model; do NOT auto-switch to the second.
            setActiveSlot('left');
            // NOTE: 가시성과 프레이밍도 한번만
            setTimeout(() => {
              applyActiveVisibility();
              focusActiveModel();
            }, 100);
          } else {
            console.log('[FusionChamber][STATUS] Left model already loaded, COMPLETELY BLOCKING re-application');
          }
        } else if (fusionStatus === 'GLB2_READY') {
          console.log('[FusionChamber][STATUS] GLB2_READY received');
          // NOTE: GLB2도 완전 차단 - 한번만 로드
          if (!loadedModelsRef.current.has('right')) {
            // Second model became ready later → load it, but keep focus on the first
            // until the user finishes marking and presses NEXT OBJECT.
            if (res?.glb2Base64) {
              console.log('[FusionChamber][STATUS] First-time applying right model from base64 payload');
              maybeSetRight(res.glb2Base64);
            } else if (specimens.right?.glbUrl) {
              console.warn('[FusionChamber][STATUS] No glb2Base64 in response; falling back to specimens.right.glbUrl');
              setGLB('right', specimens.right.glbUrl);
            } else {
              console.warn('[FusionChamber][STATUS] GLB2_READY but no payload and no specimens.right.glbUrl available yet');
            }
            // Do not switch activeSlot here; user triggers NEXT OBJECT.
          } else {
            console.log('[FusionChamber][STATUS] Right model already loaded, COMPLETELY BLOCKING re-application');
          }
        } else if (fusionStatus === 'WAITING_FOR_KEYPOINTS') {
          console.log('[FusionChamber][STATUS] WAITING_FOR_KEYPOINTS received — ensuring both sides are set');
          // NOTE: WAITING_FOR_KEYPOINTS에서도 완전 차단 - 이미 로드된건 재설정 안함
          if (res?.glb1Base64 && !loadedModelsRef.current.has('left')) {
            maybeSetLeft(res.glb1Base64);
          } else if (specimens.left?.glbUrl && !loadedModelsRef.current.has('left')) {
            setGLB('left', specimens.left.glbUrl);
          }
          if (res?.glb2Base64 && !loadedModelsRef.current.has('right')) {
            maybeSetRight(res.glb2Base64);
          } else if (specimens.right?.glbUrl && !loadedModelsRef.current.has('right')) {
            setGLB('right', specimens.right.glbUrl);
          }
        } else if (fusionStatus === 'COMPLETED') {
          console.log('[FusionChamber][STATUS] Fusion COMPLETED');
          if (res?.result) {
            console.log('[FusionChamber] Fusion result payload length:', res.result.length);
          }
        }

        // NOTE: 상태 처리 완료 후 가드 업데이트
        lastAppliedStatusRef.current = fusionStatus ?? null;
      } catch (e) {
        console.warn('[FusionChamber] Failed to fetch status payload:', e);
      }
    };

    if (
      fusionStatus === 'GLB1_READY' ||
      fusionStatus === 'GLB2_READY' ||
      fusionStatus === 'WAITING_FOR_KEYPOINTS' ||
      fusionStatus === 'COMPLETED'
    ) {
      fetchAndApply();
    }
  }, [fusionStatus, jobId, base64ToGlbUrl, setGLB, setActiveSlot, applyActiveVisibility, focusActiveModel, specimens]);

  // Effect: Setup scene
  useEffect(() => {
    console.log('FusionChamber - useEffect called, setting up scene...');
    setupScene();

    return () => {
      if (rendererRef.current && mountRef.current?.contains(rendererRef.current.domElement)) {
        mountRef.current.removeChild(rendererRef.current.domElement);
      }
      if (rendererRef.current) {
        const canvas = rendererRef.current.domElement;
        if (handleCanvasPointerDown.current) canvas.removeEventListener('pointerdown', handleCanvasPointerDown.current);
        if (handleCanvasPointerUp.current) {
          canvas.removeEventListener('pointerup', handleCanvasPointerUp.current);
          canvas.removeEventListener('pointerleave', handleCanvasPointerUp.current);
        }
        // Remove mouse fallback listeners
        canvas.removeEventListener('mousedown', handleCanvasPointerDown.current as any);
        canvas.removeEventListener('mouseup', handleCanvasPointerUp.current as any);
        const { lost, restored } = contextHandlersRef.current;
        if (lost) canvas.removeEventListener('webglcontextlost', lost);
        if (restored) canvas.removeEventListener('webglcontextrestored', restored);
        contextHandlersRef.current = {};
      }
      transformControlsRef.current?.detach();
      initializedRef.current = false;
      rendererRef.current?.dispose();
    };
  }, [setupScene]);

  // Effect: Handle mouse events
  useEffect(() => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;

    canvas.addEventListener('click', handleClick);
    return () => {
      canvas.removeEventListener('click', handleClick);
    };
  }, [handleClick]);

  // [SEQUENTIAL-RIG] when active slot changes, update visibility and reframe camera, clear selection
  useEffect(() => {
    applyActiveVisibility();
    focusActiveModel();
    transformControlsRef.current?.detach();
    setSelectedMarker(null);
  }, [activeSlot, applyActiveVisibility, focusActiveModel]);

  // Effect: Load models when specimens change
  useEffect(() => {
    console.log('FusionChamber - Specimens changed:', specimens);

    // If any panel was cleared to empty, also clear markers to avoid mismatched rig points
    if ((specimens.left.status === 'empty' || specimens.right.status === 'empty') && markerObjectsRef.current.size > 0) {
      console.log('[FusionChamber] Specimen empty detected → clearing markers');
      clearMarkersOnly();
    }

    Object.entries(specimens).forEach(([slotId, specimen]) => {
      console.log(`FusionChamber - Checking ${slotId}:`, {
        status: specimen.status,
        hasGlbUrl: !!specimen.glbUrl,
        glbUrl: specimen.glbUrl?.substring(0, 50) + '...',
        alreadyLoaded: loadedModelsRef.current.has(slotId),
        specimen: specimen
      });

      // Replace if a different file for same slot
      const existing = loadedModelsRef.current.get(slotId);
      if (
        existing &&
        specimen.status === 'ready' &&
        specimen.glbUrl &&
        ((existing as any).userData?.sourceUrl !== specimen.glbUrl)
      ) {
        console.log(`FusionChamber - New file detected for ${slotId}, replacing model`);
        if (sceneRef.current) {
          sceneRef.current.remove(existing);
        }
        existing.traverse((c: any) => {
          if (c.geometry) c.geometry.dispose?.();
          if (c.material) {
            const mats = Array.isArray(c.material) ? c.material : [c.material];
            mats.forEach((m: any) => {
              if (m.map) m.map.dispose?.();
              if (m.dispose) m.dispose();
            });
          }
        });
        loadedModelsRef.current.delete(slotId);
        loadModel(specimen.glbUrl, slotId);
        return;
      }

      if (specimen.status === 'ready' && specimen.glbUrl && !loadedModelsRef.current.has(slotId)) {
        console.log(`FusionChamber - Loading model for ${slotId}:`, specimen.glbUrl);
        loadModel(specimen.glbUrl, slotId);
      } else {
        console.log(`FusionChamber - Not loading ${slotId}:`, {
          status: specimen.status,
          hasGlbUrl: !!specimen.glbUrl,
          alreadyLoaded: loadedModelsRef.current.has(slotId),
          sceneReady: !!sceneRef.current
        });
      }

      if (specimen.status === 'empty' && loadedModelsRef.current.has(slotId)) {
        const model = loadedModelsRef.current.get(slotId);
        if (model && sceneRef.current) {
          console.log(`FusionChamber - Removing model for ${slotId}`);
          sceneRef.current.remove(model);
          model.traverse((c: any) => {
            if (c.geometry) c.geometry.dispose?.();
            if (c.material) {
              const mats = Array.isArray(c.material) ? c.material : [c.material];
              mats.forEach((m: any) => {
                if (m.map) m.map.dispose?.();
                if (m.dispose) m.dispose();
              });
            }
          });
          loadedModelsRef.current.delete(slotId);
        }
      }
    });
  }, [specimens, loadModel, clearMarkersOnly]);

  // Listen to inventory CLEAR events and clear markers in the chamber
  useEffect(() => {
    const onExternalClear = () => {
      console.log('[FusionChamber] Received fusion:clear-markers → clearing markers');
      clearMarkersOnly();
    };
    window.addEventListener('fusion:clear-markers', onExternalClear as any);
    return () => window.removeEventListener('fusion:clear-markers', onExternalClear as any);
  }, [clearMarkersOnly]);

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const rect = mountRef.current.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      cameraRef.current.aspect = rect.width / rect.height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(rect.width, rect.height);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ---- UI: 기존 키포인트 방식과 새로운 Gemini 방식 모두 지원 ----
  const canCombineKeypoints = useMemo(() => {
    const leftReady = specimens.left.status === 'ready';
    const rightReady = specimens.right.status === 'ready';
    const hasJob = !!jobId;
    return leftReady && rightReady && hasSavedL && hasSavedR && hasJob && !isSendingKeypoints;
  }, [specimens.left.status, specimens.right.status, hasSavedL, hasSavedR, jobId, isSendingKeypoints]);

  const canCombineGemini = useMemo(() => {
    const hasLeftImage = !!specimens.left.imageUrl;
    const hasRightImage = !!specimens.right.imageUrl;
    return hasLeftImage && hasRightImage && !isSendingKeypoints;
  }, [specimens.left.imageUrl, specimens.right.imageUrl, isSendingKeypoints]);

  // 키포인트 방식 우선, 없으면 Gemini 방식
  const canCombine = canCombineKeypoints || canCombineGemini;
  const useGeminiFusion = !canCombineKeypoints && canCombineGemini;

  const combineLockReason = useMemo(() => {
    if (isSendingKeypoints) return 'Fusion 진행 중입니다.';
    if (!jobId) return 'jobId가 없습니다. 3D 생성 흐름을 먼저 실행하세요.';
    if (specimens.left.status !== 'ready') return 'LEFT 모델이 준비되지 않았습니다.';
    if (specimens.right.status !== 'ready') return 'RIGHT 모델이 준비되지 않았습니다.';
    if (!hasSavedL && !hasSavedR) return '좌·우 모두 EXPORT JSON이 필요합니다.';
    if (!hasSavedL) return 'LEFT에서 EXPORT JSON이 필요합니다.';
    if (!hasSavedR) return 'RIGHT에서 EXPORT JSON이 필요합니다.';
    return '조건을 확인하세요.';
  }, [isSendingKeypoints, jobId, specimens.left.status, specimens.right.status, hasSavedL, hasSavedR]);

  const combineLabel = isSendingKeypoints
    ? '전송 중...'
    : (canCombineKeypoints ? 'COMBINE' : (useGeminiFusion ? 'GEMINI FUSION' : 'COMBINE (LOCKED)'));

  // ---- UI: export / next button labels & availability ----
  const otherSlot: SlotId = activeSlot === 'left' ? 'right' : 'left';
  const otherReady = specimens[otherSlot].status === 'ready';
  const postExportWaiting = postExportPendingSwitch && activeSlot === 'left' && !otherReady;
  const canExport = markers.length === KEYPOINTS_GUIDE.length && !isSendingKeypoints;
  const exportLabel = !postExportPendingSwitch
    ? `EXPORT JSON (${activeSlot.toUpperCase()})`
    : (postExportWaiting ? 'WAITING (GLB2)' : 'NEXT OBJECT');
  const exportTitle = !postExportPendingSwitch
    ? `현재 객체의 키포인트를 JSON으로 저장합니다. (필수 개수: ${KEYPOINTS_GUIDE.length})`
    : (postExportWaiting ? 'GLB2가 준비되면 NEXT OBJECT로 전환됩니다.' : '다음 객체로 전환합니다.');
  const exportButtonDisabled = (!postExportPendingSwitch && !canExport) || (postExportPendingSwitch && postExportWaiting);

  return (
    <div className="relative h-full bg-slate-800/60 backdrop-blur-sm rounded-xl border border-emerald-400/40 overflow-hidden">
      {/* 상단 헤더 */}
      <div className="absolute top-0 left-0 right-0 bg-slate-900/80 border-b border-emerald-400/30 p-3 z-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-emerald-400 text-sm font-mono">FUSION CHAMBER</span>
            <span className="ml-3 text-xs text-emerald-300/60 font-mono">(ESC to remove)</span>
            <span className="ml-3 text-[10px] font-mono text-emerald-300/60">
              L:{specimens.left.imageUrl?'IMG':'×'} R:{specimens.right.imageUrl?'IMG':'×'} |
              Fusion:{canCombine?'✓':'×'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowGuide(true)}
              className="px-3 py-1 text-xs font-mono rounded border border-emerald-400/60 bg-emerald-400/10 text-emerald-400 hover:bg-emerald-400/20"
            >
              KEYPOINT GUIDE
            </button>

            {/* Clear All: GLB + 마커 초기화 */}
            <button
              onClick={() => {
                clearChamber();
                try {
                  clearSpecimen('left');
                  clearSpecimen('right');
                } catch {}
              }}
              className="px-3 py-1 text-xs font-mono rounded border border-rose-400/60 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20"
              title="모든 모델과 마커를 초기화합니다."
            >
              CLEAR ALL
            </button>

            {/* [ADDED] Export JSON / Next Object */}
            <button
              disabled={exportButtonDisabled}
              onClick={() => {
                if (!postExportPendingSwitch) {
                  return exportMarkers();
                }
                if (postExportWaiting) {
                  return; // GLB2 not ready; stay in WAITING state
                }
                return handleNextObject();
              }}
              className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
                postExportPendingSwitch
                  ? 'border-amber-400/60 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
                  : (canExport
                      ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
                      : 'border-gray-500/60 bg-gray-500/10 text-gray-500 cursor-not-allowed')
              }`}
              title={exportTitle}
            >
              {exportLabel}
            </button>

            <button
              onClick={handleGeminiFusion}
              disabled={!canCombine}
              className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
                canCombine
                  ? 'border-purple-400/60 bg-purple-400/10 text-purple-300 hover:bg-purple-400/20'
                  : 'border-gray-500/60 bg-gray-500/10 text-gray-500 cursor-not-allowed'
              }`}
              title={canCombine ? 'Gemini로 두 동물을 융합합니다.' : combineLockReason}
            >
              {combineLabel}
            </button>
          </div>
        </div>
      </div>

      {/* 3D Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* [ADDED] 최근 마커 깊이 조절 슬라이더 */}
      <div className="absolute left-3 bottom-3 z-30 bg-slate-900/80 border border-emerald-400/30 rounded-md px-3 py-2">
        <div className="text-emerald-300 text-xs font-mono mb-1">DEPTH (last marker)</div>
        <input
          type="range"
          min={-0.2}
          max={0.2}
          step={0.005}
          value={depthValue}
          onChange={(e) => setDepthValue(parseFloat(e.target.value))}
          className="w-56 accent-emerald-400"
          title="표면 기준 안/밖으로 미세 조절"
        />
      </div>

      {/* [ADDED] 사용 방법 안내 (상시 오버레이) */}
      <div className="absolute right-3 bottom-3 z-30 bg-slate-900/80 border border-emerald-400/30 rounded-md px-3 py-2 text-emerald-300 text-xs font-mono space-y-0.5">
        <div><span className="text-emerald-400">Shift+Click</span>: 포인트 추가</div>
        <div><span className="text-emerald-400">ESC</span>: 마지막 포인트 삭제</div>
        <div><span className="text-emerald-400">← → ↑ ↓ / W S</span>: 미세 이동</div>
        <div><span className="text-emerald-400">슬라이더</span>: 깊이(노멀 방향) 조절</div>
      </div>

      {/* Keypoint Guide Panel */}
      {showGuide && (
        <div className="absolute bottom-3 left-3 right-3 z-20">
          <div className="bg-slate-900/80 rounded-lg border border-emerald-400/30 p-3 text-emerald-300 text-xs font-mono">
            <div className="mb-2 flex items-center justify-between">
              <span>KEYPOINT GUIDE</span>
              <button
                onClick={() => setShowGuide(false)}
                className="px-2 py-0.5 rounded border border-emerald-400/50 hover:bg-emerald-400/10"
              >
                Close
              </button>
            </div>
            <ol className="grid grid-cols-3 gap-2">
              {KEYPOINTS_GUIDE.map((k) => (
                <li key={k.id} className="flex items-center space-x-2">
                  <span className="w-6 text-right">{k.id}.</span>
                  <span>{k.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Error banner */}
      {keypointError && (
        <div className="absolute bottom-3 left-3 right-3 z-20">
          <div className="bg-red-900/60 border border-red-400/40 text-red-100 text-xs font-mono rounded p-2">
            {keypointError}
          </div>
        </div>
      )}
    </div>
  );
}

