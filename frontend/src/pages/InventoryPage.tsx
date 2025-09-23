// src/components/GLBViewer.tsx
import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ===== 방향 유틸 (r160 미만 호환) =====
function angleDifference(a: number, b: number) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  return d < -Math.PI ? d + Math.PI * 2 : d;
}

// ===== 말 모델 전방축/발 위치 보정 =====
// 보통 glTF 전방 보정은 ±90° 중 하나입니다. (필요 시 ±몇 도 미세 조정)
const MODEL_YAW_FIX = -Math.PI / 2;
const HORSE_Y_OFFSET = 1.0;

// [추가] 초원 전체를 위로 올릴 위치(y축)
const ISLAND_Y_OFFSET = 5.0;

type HorseController = {
  obj: THREE.Object3D;            // 이동/회전용 actor(부모)
  mesh: THREE.Object3D;           // 실제 말 메쉬
  mixer?: THREE.AnimationMixer;
  baseWalkSpeed: number;
  moveSpeed: number;
  target: THREE.Vector2;
  yaw: number;
  isTurningBack: boolean;
};

const GLBViewer = () => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;

    // ---------------- Renderer ----------------
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    // @ts-ignore
    renderer.outputColorSpace = THREE.SRGBColorSpace ?? THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0xCFE2F3, 1);

    // ---------------- Scene / Camera / Env ----------------
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xBFE3FF, 35, 160);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.set(0, 16, 28);
    camera.lookAt(0, 8, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // ---------------- Lights ----------------
    const hemi = new THREE.HemisphereLight(0xffffff, 0x5a7a78, 0.7);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(10, 18, 8);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 80;
    dir.shadow.bias = -0.00015;
    scene.add(dir);

    // ---------------- Loaders ----------------
    const tLoader = new THREE.TextureLoader();
    const gltfLoader = new GLTFLoader();
    const loadTex = (url: string) =>
      new Promise<THREE.Texture>((resolve, reject) => {
        tLoader.load(url, (tex) => resolve(tex), undefined, reject);
      });
    const tryLoadEXR = async (url: string) => {
      try {
        const loader = new EXRLoader();
        return await new Promise<THREE.DataTexture>((res, rej) => {
          loader.load(url, (dt) => res(dt), undefined, rej);
        });
      } catch {
        return null;
      }
    };
    const loadGLB = (url: string) =>
      new Promise<any>((resolve, reject) => {
        gltfLoader.load(url, (gltf) => resolve(gltf), undefined, reject);
      });

    // ====== 바람 셰이더 유니폼 풀 ======
    const windUniformPools: Array<Record<string, any>> = [];
    const addWindToStandardMaterial = (
      mat: THREE.MeshStandardMaterial,
      params: { amp?: number; freq?: number; speed?: number; height?: number }
    ) => {
      const { amp = 0.18, freq = 2.2, speed = 1.2, height = 1.4 } = params;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        shader.uniforms.uAmp = { value: amp };
        shader.uniforms.uFreq = { value: freq };
        shader.uniforms.uSpeed = { value: speed };
        shader.uniforms.uHeight = { value: height };
        shader.uniforms.uNoise = { value: 0.35 };
        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform float uAmp;
           uniform float uFreq;
           uniform float uSpeed;
           uniform float uHeight;
           uniform float uNoise;`
        );
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          vec3 transformed = vec3( position );
          float v = (position.y + 0.5 * uHeight) / uHeight;
          v = clamp(v, 0.0, 1.0);
          float n = sin(position.x * 3.1 + position.y * 1.7) * 0.5 + 0.5;
          float phase = uFreq * (position.y * 0.8) + uTime * uSpeed + uNoise * n * 6.28318;
          float sway = uAmp * v * (0.6 + 0.4 * n) * sin(phase);
          transformed.x += sway;
          transformed.z += 0.15 * uAmp * v * v;
          `
        );
        windUniformPools.push(shader.uniforms);
      };
      mat.needsUpdate = true;
      return mat;
    };

    // ============================================================
    // Floating Island (helpers)
    // ============================================================
    const createFloatingIsland = async () => {
      // Soil PBR
      const [soilDiff, soilRough, soilDisp] = await Promise.all([
        loadTex('/assets/soil/red_mud_stones_diff_4k.jpg'),
        loadTex('/assets/soil/red_mud_stones_rough_4k.jpg'),
        loadTex('/assets/soil/red_mud_stones_disp_4k.png'),
      ]);
      const soilNormalEXR = await tryLoadEXR('/assets/soil/red_mud_stones_nor_gl_4k.exr');

      // @ts-ignore
      soilDiff.colorSpace = THREE.SRGBColorSpace;
      [soilDiff, soilRough, soilDisp].forEach((t: any) => {
        if (!t) return;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(3, 4);
        t.anisotropy = 8;
      });

      const radius = 16;
      const height = 3.6;

      const sideMat = new THREE.MeshStandardMaterial({
        map: soilDiff,
        roughnessMap: soilRough,
        displacementMap: soilDisp,
        displacementScale: 0.08,
        roughness: 1.0,
        metalness: 0.0,
        normalMap: soilNormalEXR ?? undefined,
      });
      const bottomMat = sideMat.clone();
      bottomMat.displacementMap = null;
      bottomMat.displacementScale = 0.0;
      const dummyTopMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

      const cylinderGeo = new THREE.CylinderGeometry(radius, radius, height, 128, 16, false);
      const islandBase = new THREE.Mesh(cylinderGeo, [sideMat, dummyTopMat, bottomMat]);
      islandBase.position.y = height * 0.5 + ISLAND_Y_OFFSET;
      islandBase.castShadow = true;
      islandBase.receiveShadow = true;
      scene.add(islandBase);

      // Top terrain
      const topRadius = radius * 0.983;
      const baseY = height + 0.04;

      const topGeo = new THREE.CircleGeometry(topRadius, 256);
      {
        const pos = topGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const r = Math.sqrt(x * x + y * y) / topRadius;
          const hill = (1 - r) * 0.45 + (Math.sin(x * 0.6) + Math.cos(y * 0.6)) * 0.06;
          pos.setZ(i, hill);
        }
        topGeo.computeVertexNormals();
      }
      const topMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#5f7f3a'),
        roughness: 0.9,
        metalness: 0.0,
      });
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.rotation.x = -Math.PI / 2;
      topMesh.position.y = baseY + ISLAND_Y_OFFSET;
      topMesh.receiveShadow = true;
      scene.add(topMesh);

      // Edge ring
      const edgeRing = new THREE.Mesh(
        new THREE.RingGeometry(topRadius * 0.965, radius * 0.995, 96),
        new THREE.MeshStandardMaterial({ color: '#6b4328', roughness: 1, metalness: 0 })
      );
      edgeRing.rotation.x = -Math.PI / 2;
      edgeRing.position.y = height + 0.03 + ISLAND_Y_OFFSET;
      edgeRing.receiveShadow = true;
      scene.add(edgeRing);

      // Grass — instanced + wind
      const [grassDiff, grassAlpha] = await Promise.all([
        loadTex('/assets/grass/grass_bermuda_01_diff_4k.jpg'),
        loadTex('/assets/grass/grass_bermuda_01_alpha_4k.png'),
      ]);
      // @ts-ignore
      grassDiff.colorSpace = THREE.SRGBColorSpace;
      grassDiff.anisotropy = 8;
      grassAlpha.anisotropy = 8;

      const heightAt = (x: number, z: number) => {
        const r = Math.sqrt(x * x + z * z) / topRadius;
        const hill = (1 - r) * 0.45 + (Math.sin(x * 0.6) + Math.cos(z * 0.6)) * 0.06;
        return baseY + hill + 0.02 + ISLAND_Y_OFFSET;
      };

      type Tile = { u0: number; v0: number; u1: number; v1: number; scale: number };
      const tiles: Tile[] = [
        { u0: 0.00, v0: 0.50, u1: 0.25, v1: 0.75, scale: 1.0 },
        { u0: 0.25, v0: 0.50, u1: 0.50, v1: 0.75, scale: 1.0 },
        { u0: 0.50, v0: 0.50, u1: 0.75, v1: 0.75, scale: 1.1 },
        { u0: 0.75, v0: 0.50, u1: 1.00, v1: 0.75, scale: 0.9 },
        { u0: 0.00, v0: 0.25, u1: 0.25, v1: 0.50, scale: 1.2 },
        { u0: 0.25, v0: 0.25, u1: 0.50, v1: 0.50, scale: 1.0 },
        { u0: 0.50, v0: 0.25, u1: 0.75, v1: 0.50, scale: 1.3 },
        { u0: 0.75, v0: 0.25, u1: 1.00, v1: 0.50, scale: 1.1 },
      ];

      const CARD_W = 1.0, CARD_H = 1.4;
      const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H, 1, 1);

      const makeMatForTile = (t: Tile) => {
        const map = grassDiff.clone();
        const alpha = grassAlpha.clone();
        const du = t.u1 - t.u0, dv = t.v1 - t.v0;
        map.repeat.set(du, dv); map.offset.set(t.u0, t.v0);
        alpha.repeat.set(du, dv); alpha.offset.set(t.u0, t.v0);
        map.needsUpdate = alpha.needsUpdate = true;

        const mat = new THREE.MeshStandardMaterial({
          map, alphaMap: alpha, transparent: true, alphaTest: 0.45,
          roughness: 0.8, metalness: 0.0, side: THREE.DoubleSide,
        });
        addWindToStandardMaterial(mat, { amp: 0.18, freq: 2.2, speed: 1.2, height: CARD_H });
        return mat;
      };

      const m4 = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const v3 = new THREE.Vector3();
      const ORIENTS = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4];
      const COUNT_PER_ORIENT = 500;

      const randomPointOnDisc = () => {
        const r = topRadius * Math.sqrt(Math.random());
        const th = Math.random() * Math.PI * 2;
        return { x: Math.cos(th) * r, z: Math.sin(th) * r };
      };

      tiles.forEach((t) => {
        const mat = makeMatForTile(t);
        ORIENTS.forEach((orient) => {
          const im = new THREE.InstancedMesh(cardGeo, mat, COUNT_PER_ORIENT);
          im.castShadow = true;
          scene.add(im);
          for (let i = 0; i < COUNT_PER_ORIENT; i++) {
            const { x, z } = randomPointOnDisc();
            const y = heightAt(x, z);
            const s = (0.55 + Math.random() * 0.65) * t.scale;
            const tiltX = (Math.random() - 0.5) * 0.18;
            const tiltZ = (Math.random() - 0.5) * 0.18;
            const yaw = orient + (Math.random() - 0.5) * 0.25;
            q.setFromEuler(new THREE.Euler(tiltX, yaw, tiltZ));
            m4.compose(v3.set(x, y, z), q, new THREE.Vector3(s, s, s));
            im.setMatrixAt(i, m4);
          }
          im.instanceMatrix.needsUpdate = true;
        });
      });

      const getHeightAtXZ = (x: number, z: number) => {
        const r = Math.sqrt(x * x + z * z) / topRadius;
        const hill = (1 - r) * 0.45 + (Math.sin(x * 0.6) + Math.cos(z * 0.6)) * 0.06;
        return baseY + hill + ISLAND_Y_OFFSET;
      };

      return { radius: topRadius, getHeightAtXZ };
    };

    // ============================================================
    // Horse: load + wander
    // ============================================================
    const mixers: THREE.AnimationMixer[] = [];
    let horse: HorseController | null = null;

    const randOnDisc = (rMax: number) => {
      const r = rMax * Math.sqrt(Math.random());
      const th = Math.random() * Math.PI * 2;
      return new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r);
    };
    const chooseNewTarget = (radius: number) => randOnDisc(radius * 0.85);

    const spawnHorse = async (island: { radius: number; getHeightAtXZ: (x: number, z: number) => number }) => {
      const gltf = await loadGLB('/assets/horse.glb');
      const horseMesh = gltf.scene;

      // 그림자/색공간
      horseMesh.traverse((n: any) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
          const mat = n.material as THREE.MeshStandardMaterial;
          if (mat && (mat as any).map) {
            // @ts-ignore
            (mat as any).map.colorSpace = THREE.SRGBColorSpace ?? THREE.sRGBEncoding;
          }
        }
      });

      // 부모 그룹(이동/회전 담당) + 전방 보정
      const actor = new THREE.Group();
      horseMesh.rotation.y += MODEL_YAW_FIX;

      const p = randOnDisc(island.radius * 0.3);
      const y = island.getHeightAtXZ(p.x, p.y) + HORSE_Y_OFFSET;
      actor.position.set(p.x, y, p.y);
      actor.rotation.y = Math.random() * Math.PI * 2;
      actor.scale.setScalar(1.2);
      actor.add(horseMesh);
      scene.add(actor);

      // 애니메이션
      let walkClip: THREE.AnimationClip | null = null;
      if (gltf.animations?.length) {
        walkClip = gltf.animations.find((c: any) => c.name?.toLowerCase?.().includes('walk')) || gltf.animations[0];
      }
      let mixer: THREE.AnimationMixer | undefined;
      if (walkClip) {
        mixer = new THREE.AnimationMixer(horseMesh);
        mixer.clipAction(walkClip).play();
        mixers.push(mixer);
      }

      horse = {
        obj: actor,
        mesh: horseMesh,
        mixer,
        baseWalkSpeed: 1.6,
        moveSpeed: 1.6,
        target: chooseNewTarget(island.radius),
        yaw: actor.rotation.y,
        isTurningBack: false,
      };
    };

    // ============================================================
    // bootstrap
    // ============================================================
    let islandRef: { radius: number; getHeightAtXZ: (x: number, z: number) => number } | null = null;

    (async () => {
      islandRef = await createFloatingIsland();
      await spawnHorse(islandRef);
    })();

    // ---------------- Loop / Resize ----------------
    const clock = new THREE.Clock();
    const forward = new THREE.Vector3();
    // const Y_AXIS = new THREE.Vector3(0, 1, 0);

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();

      // 잔디 바람 시간 업데이트
      const t = clock.elapsedTime;
      for (const u of windUniformPools) {
        if (u && u.uTime) u.uTime.value = t;
      }

      // 말 이동/회전/애니메이션
      if (horse && islandRef) {
        const pos = horse.obj.position;
        const target = horse.target;
        
        const distFromCenter = Math.hypot(pos.x, pos.z);

        // [수정] 경계를 벗어나면 즉시 위치를 강제로 안쪽으로 되돌립니다.
        if (distFromCenter > islandRef.radius) {
          const ratio = islandRef.radius / distFromCenter;
          pos.x *= ratio;
          pos.z *= ratio;
          // 경계에 닿았으므로 새로운 목표를 설정합니다.
          horse.isTurningBack = false; // '회피 모드'를 해제하고
          horse.target = chooseNewTarget(islandRef.radius); // 새 목표를 설정
        }

        const dx = target.x - pos.x;
        const dz = target.y - pos.z;
        const distToTarget = Math.hypot(dx, dz);
        
        // 목표에 도달하면 새로운 목표를 설정
        if (distToTarget < 0.6) {
          horse.target = chooseNewTarget(islandRef.radius);
          horse.moveSpeed = horse.baseWalkSpeed;
        }

        // 1. 타깃을 향해 회전
        const dirAngle = Math.atan2(dz, dx);
        const turnSpeed = 3.0; // rad/s
        const dYaw = angleDifference(horse.yaw, dirAngle);
        horse.yaw += THREE.MathUtils.clamp(dYaw, -turnSpeed * dt, turnSpeed * dt);
        horse.obj.rotation.y = horse.yaw;

        // 2. 말의 실제 머리 방향으로 이동
        horse.mesh.getWorldDirection(forward);
        forward.multiplyScalar(-1);
        forward.y = 0;
        
        const step = Math.min(distToTarget, horse.moveSpeed * dt);
        pos.x += forward.x * step;
        pos.z += forward.z * step;

        // 4. 지면 붙이기(발 보정 포함)
        pos.y = islandRef.getHeightAtXZ(pos.x, pos.z) + HORSE_Y_OFFSET;

        if (horse.mixer) {
          const timeScale = horse.moveSpeed / horse.baseWalkSpeed;
          horse.mixer.timeScale = THREE.MathUtils.clamp(timeScale, 0.6, 1.6);
          horse.mixer.update(dt);
        }
      }

      camera.lookAt(0, 8, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        background: 'transparent',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={bgCanvasRef}
        style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '108px',
          backgroundColor: '#D9D9D9',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '237px',
            height: '100%',
            backgroundColor: '#C9C9C9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: '-20px',
          }}
        >
          <span style={{ fontSize: 18, fontWeight: 'bold' }}>인벤토리</span>
        </div>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
          <div style={{ width: 54, height: 54, backgroundColor: '#888', borderRadius: 8 }} />
          <div style={{ width: 56, height: 56, backgroundColor: '#888', borderRadius: 8 }} />
          <div style={{ width: 57, height: 57, backgroundColor: '#888', borderRadius: 8 }} />
        </div>
      </div>
    </div>
  );
};

export default GLBViewer;