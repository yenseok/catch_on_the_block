// normalizeGLB.ts - 메모리 누수 문제 해결 버전

import * as THREE from "three";

export type NormalizeOptions = {
  targetFootprint?: number; // 목표 바닥 면적 (기본값: 1.0)
  preferHeight?: boolean;   // true면 높이 기준으로 스케일링
};

export type NormalizeResult = {
  finalBox: THREE.Box3;
  finalSize: THREE.Vector3;
};

/**
 * Object3D의 모든 버텍스를 실제로 샘플링하여 가장 낮은 Y 좌표를 찾음
 * 바운딩 박스와 달리 실제 지오메트리의 최하단 점을 정확히 찾음
 */
export function findLowestVertexY(root: THREE.Object3D): number {
  let lowestY = Infinity;
  root.updateWorldMatrix(true, true);

  root.traverse((obj: any) => {
    if (obj.isMesh && obj.geometry && obj.geometry.attributes?.position) {
      const positions = obj.geometry.attributes.position;
      const vertex = new THREE.Vector3();

      // 모든 버텍스를 확인 (너무 많으면 샘플링)
      const sampleStep = positions.count > 10000 ? Math.ceil(positions.count / 5000) : 1;

      for (let i = 0; i < positions.count; i += sampleStep) {
        vertex.set(
          positions.getX(i),
          positions.getY(i),
          positions.getZ(i)
        ).applyMatrix4(obj.matrixWorld);

        if (vertex.y < lowestY) {
          lowestY = vertex.y;
        }
      }
    }
  });

  // 버텍스가 없는 경우 바운딩박스 사용
  if (lowestY === Infinity) {
    const box = computeMeshWorldBox(root);
    lowestY = box.min.y;
    console.warn('⚠️ No vertices found, using bounding box minimum');
  }

  return lowestY;
}

/**
 * Object3D의 모든 Mesh를 순회하여 월드 공간에서의 바운딩 박스를 계산
 */
export function computeMeshWorldBox(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateWorldMatrix(true, true);

  root.traverse((obj: any) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.computeBoundingBox?.();
      if (obj.geometry.boundingBox) {
        tmp.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(tmp);
      }
    }
  });

<<<<<<< HEAD
  // SkinnedMesh나 불안정한 boundingBox의 경우를 위한 폴백
  if (box.isEmpty()) {
    box.setFromObject(root);
  }
  return box;
}

/**
 * 여러 회전 후보를 테스트하여 가장 자연스러운 자세를 찾는 함수
 * **주요 수정 사항**: 임시 객체 생성 후 메모리 누수 방지를 위해 제거 로직 추가
 */
export function chooseOptimalOrientation(root: THREE.Object3D): THREE.Quaternion {
  const originalQuaternion = root.quaternion.clone();
  const createQuaternion = (euler: THREE.Euler) => new THREE.Quaternion().setFromEuler(euler);

  const candidates = [
    originalQuaternion.clone(),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(Math.PI/2, 0, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(-Math.PI/2, 0, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, 0, Math.PI/2))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, 0, -Math.PI/2))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(Math.PI, 0, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, 0, Math.PI))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, Math.PI/2, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, -Math.PI/2, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(0, Math.PI, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(Math.PI/2, Math.PI/2, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(Math.PI/2, -Math.PI/2, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(-Math.PI/2, Math.PI/2, 0))),
    originalQuaternion.clone().multiply(createQuaternion(new THREE.Euler(-Math.PI/2, -Math.PI/2, 0))),
  ];

  let bestQuaternion = candidates[0];
  let bestScore = -Infinity;
  let bestIndex = 0;

  console.log('🔄 Testing orientation candidates...');

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    
    // 임시 복사본 생성
    const tempRoot = root.clone(true);
    tempRoot.quaternion.copy(candidate);
    
    const score = evaluateOrientationScore(tempRoot, i);

    if (score > bestScore) {
      bestScore = score;
      bestQuaternion = candidate;
=======
  // Fallback for SkinnedMesh or unstable boundingBox cases
  if (box.isEmpty()) {
    box.setFromObject(root);
  }

  return box;
}

export function chooseUprightQuaternion(root: THREE.Object3D): THREE.Quaternion {
  const orig = root.quaternion.clone();
  const q = (e: THREE.Euler) => new THREE.Quaternion().setFromEuler(e);

  // Systematic rotation candidates: prioritize forward-facing orientations
  const cands = [
    orig, // identity
    orig.clone().multiply(q(new THREE.Euler(Math.PI / 2, 0, 0))),     // X+90° (face forward)
    orig.clone().multiply(q(new THREE.Euler(-Math.PI / 2, 0, 0))),    // X-90° (face backward)
    orig.clone().multiply(q(new THREE.Euler(0, 0, Math.PI / 2))),     // Z+90°
    orig.clone().multiply(q(new THREE.Euler(0, 0, -Math.PI / 2))),    // Z-90°
    orig.clone().multiply(q(new THREE.Euler(Math.PI, 0, 0))),         // X180° (upside down)
    orig.clone().multiply(q(new THREE.Euler(0, 0, Math.PI))),         // Z180°
    orig.clone().multiply(q(new THREE.Euler(0, Math.PI / 2, 0))),     // Y+90° (turn right)
    orig.clone().multiply(q(new THREE.Euler(0, -Math.PI / 2, 0))),    // Y-90° (turn left)
    orig.clone().multiply(q(new THREE.Euler(0, Math.PI, 0))),         // Y180° (turn around)
    // Complex combinations
    orig.clone().multiply(q(new THREE.Euler(Math.PI / 2, Math.PI / 2, 0))), // forward + turn
    orig.clone().multiply(q(new THREE.Euler(Math.PI / 2, -Math.PI / 2, 0))), // forward + turn other way
  ];

  const scorePose = (quat: THREE.Quaternion, index: number) => {
    root.quaternion.copy(quat);
    root.updateWorldMatrix(true, true);
    const box = computeMeshWorldBox(root);
    const size = new THREE.Vector3();
    box.getSize(size);

    if (size.x < 1e-6 || size.y < 1e-6 || size.z < 1e-6) {
      console.log(`❌ Candidate ${index}: Invalid size`, size);
      return -1000;
    }

    const height = size.y;
    const width = Math.max(size.x, size.z);
    const minY = box.min.y;

    // 1. Ground contact: bottom should be at or near ground level
    const groundContact = 1 - Math.min(1, Math.abs(minY) / (height + 1e-6));

    // 2. Upright preference: height should be greater than width
    const uprightness = height > width ? (height / width - 1) : -(width / height - 1);

    // 3. Stability: center of mass should be in lower half
    const centerY = (box.min.y + box.max.y) * 0.5;
    const normalizedCenterY = (centerY - box.min.y) / height;
    const stability = normalizedCenterY < 0.6 ? 1 : Math.max(0, 1 - (normalizedCenterY - 0.6) * 2);

    // 4. Forward-facing bonus: prefer Z-forward orientations (negative Z is forward in Three.js)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
    const forwardFacing = Math.max(0, -forward.z); // bonus for facing -Z

    // 5. Anti-upside-down: heavily penalize if "up" direction is pointing down
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
    const upsideDown = up.y < -0.5 ? -10 : 0; // heavy penalty for upside down

    // 6. Geometric analysis: sample points to find "feet" vs "head"
    let bottomDensity = 0;
    let totalSamples = 0;
    const bottomThreshold = box.min.y + height * 0.25; // bottom 25%

    root.traverse((obj: any) => {
      if (obj.isMesh && obj.geometry && obj.geometry.attributes.position) {
        const positions = obj.geometry.attributes.position;
        const step = Math.max(1, Math.floor(positions.count / 30));
        for (let i = 0; i < positions.count; i += step) {
          const worldPos = new THREE.Vector3(
            positions.getX(i),
            positions.getY(i),
            positions.getZ(i)
          ).applyMatrix4(obj.matrixWorld);

          if (worldPos.y <= bottomThreshold) bottomDensity++;
          totalSamples++;
        }
      }
    });

    const footLikeness = totalSamples > 0 ? bottomDensity / totalSamples : 0.5;
    const score = groundContact * 10 + uprightness * 3 + stability * 5 + footLikeness * 2 + forwardFacing * 1.5 + upsideDown;

    console.log(`🔍 Candidate ${index}:`, {
      size: { w: width.toFixed(2), h: height.toFixed(2) },
      minY: minY.toFixed(3),
      groundContact: groundContact.toFixed(2),
      uprightness: uprightness.toFixed(2),
      stability: stability.toFixed(2),
      footLikeness: footLikeness.toFixed(2),
      forwardFacing: forwardFacing.toFixed(2),
      upsideDown: upsideDown.toFixed(0),
      score: score.toFixed(2)
    });

    return score;
  };

  console.log('🔄 Testing orientation candidates...');
  let best = cands[0];
  let bestScore = -Infinity;
  let bestIndex = 0;

  for (let i = 0; i < cands.length; i++) {
    const s = scorePose(cands[i], i);
    if (s > bestScore) {
      bestScore = s;
      best = cands[i];
>>>>>>> 7c3ad3d (fix: 업로드파일, glb오류 수정)
      bestIndex = i;
    }
    
    // **중요 수정**: 테스트 후 임시 객체 제거 (메모리 누수 방지)
    // Three.js의 dispose는 재질과 지오메트리도 해제하므로,
    // 이 임시 객체에만 적용되도록 해야합니다.
    tempRoot.traverse((obj: any) => {
      if (obj.isMesh) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m: any) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      }
    });
  }

  console.log(`✅ Best orientation: Candidate ${bestIndex} with score ${bestScore.toFixed(2)}`);
<<<<<<< HEAD
  return bestQuaternion;
=======
  return best;
>>>>>>> 7c3ad3d (fix: 업로드파일, glb오류 수정)
}

/**
 * 특정 자세에 대한 점수를 계산하는 함수
 */
function evaluateOrientationScore(root: THREE.Object3D, candidateIndex: number): number {
  const box = computeMeshWorldBox(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.x < 1e-6 || size.y < 1e-6 || size.z < 1e-6) {
    console.log(`❌ Candidate ${candidateIndex}: Invalid size`);
    return -1000;
  }

  const height = size.y;
  const width = Math.max(size.x, size.z);
  const minY = box.min.y;

  const groundContact = 1 - Math.min(1, Math.abs(minY) / (height + 1e-6));
  const uprightness = height > width ? (height / width - 1) : -(width / height - 1);
  const centerY = (box.min.y + box.max.y) * 0.5;
  const normalizedCenterY = (centerY - box.min.y) / height;
  const stability = normalizedCenterY < 0.6 ? 1 : Math.max(0, 1 - (normalizedCenterY - 0.6) * 2);

  const forwardVector = new THREE.Vector3(0, 0, -1).applyQuaternion(root.quaternion);
  const forwardFacing = Math.max(0, -forwardVector.z);
  const upVector = new THREE.Vector3(0, 1, 0).applyQuaternion(root.quaternion);
  const antiUpsideDown = upVector.y < -0.5 ? -20 : 0;

  let bottomVertexCount = 0;
  let totalVertexCount = 0;
  const bottomThreshold = box.min.y + height * 0.15;

  root.traverse((obj: any) => {
    if (obj.isMesh && obj.geometry && obj.geometry.attributes?.position) {
      const positions = obj.geometry.attributes.position;
      const sampleStep = Math.max(1, Math.floor(positions.count / 50));

      for (let i = 0; i < positions.count; i += sampleStep) {
        const worldPos = new THREE.Vector3(
          positions.getX(i),
          positions.getY(i),
          positions.getZ(i)
        ).applyMatrix4(obj.matrixWorld);

        if (worldPos.y <= bottomThreshold) bottomVertexCount++;
        totalVertexCount++;
      }
    }
  });

  const footLikeness = totalVertexCount > 0 ? bottomVertexCount / totalVertexCount : 0.5;

  const finalScore =
    groundContact * 10 +
    uprightness * 5 +
    stability * 5 +
    footLikeness * 4 +
    forwardFacing * 2 +
    antiUpsideDown;

  console.log(`🔍 Candidate ${candidateIndex}: height=${height.toFixed(2)}, ground=${groundContact.toFixed(2)}, upright=${uprightness.toFixed(2)}, stable=${stability.toFixed(2)}, foot=${footLikeness.toFixed(2)}, forward=${forwardFacing.toFixed(2)}, score=${finalScore.toFixed(2)}`);

  return finalScore;
}

/**
 * GLB 모델을 정규화하는 메인 함수
 * 1. 올바른 방향으로 회전
 * 2. 바닥에 고정 (Y=0)
 * 3. 크기 통일
 */
export function normalizeGLB(
  sceneRoot: THREE.Object3D,
<<<<<<< HEAD
  options: NormalizeOptions = {}
): NormalizeResult {
  const { targetFootprint = 1.08, preferHeight = false } = options;

  console.log('🔄 Starting GLB normalization...');

  // ==================== 1단계: 올바른 방향으로 회전 ====================
  const optimalQuaternion = chooseOptimalOrientation(sceneRoot);
  sceneRoot.quaternion.copy(optimalQuaternion);
=======
  opts: NormalizeOptions = {}
) {
  const { targetFootprint = 1.08, preferHeight = false } = opts;

  console.log('🔄 Starting GLB normalization for model...');

  // 1) Apply upright quaternion - find best orientation
  const q = chooseUprightQuaternion(sceneRoot);
  sceneRoot.quaternion.copy(q);
>>>>>>> 7c3ad3d (fix: 업로드파일, glb오류 수정)
  sceneRoot.updateWorldMatrix(true, true);
  console.log('✅ Optimal orientation applied');

<<<<<<< HEAD
  // ==================== 2단계: 크기 정규화 ====================
  const boxForScale = computeMeshWorldBox(sceneRoot);
  const sizeForScale = new THREE.Vector3();
  boxForScale.getSize(sizeForScale);

  const scalingBasis = preferHeight ? sizeForScale.y : Math.max(sizeForScale.x, sizeForScale.z);

  if (scalingBasis > 1e-6) {
    const scale = targetFootprint / scalingBasis;
    const clampedScale = Math.max(0.01, Math.min(100, scale));

    sceneRoot.scale.setScalar(clampedScale);
    sceneRoot.updateWorldMatrix(true, true);
    console.log(`✅ Scale applied: ${clampedScale.toFixed(3)} (original: ${scale.toFixed(3)})`);
  }

  // ==================== 3단계: 위치 정규화 (중심 + 실제 발바닥 바닥 고정) ====================
=======
  // Additional correction for common problematic orientations (robust axis fix)
  // 1) If up-vector points down, flip 180° around X (put up back to +Y)
  {
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sceneRoot.quaternion);
    if (up.y < 0) {
      const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
      sceneRoot.quaternion.multiply(flip);
      sceneRoot.updateWorldMatrix(true, true);
    }
  }
  // 2) If forward vector is too vertical (looking up/down), tilt ±90° around X to make it horizontal
  {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(sceneRoot.quaternion);
    if (Math.abs(forward.y) > 0.6) {
      const sign = forward.y > 0 ? -1 : 1; // looking up -> -90°, looking down -> +90°
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sign * Math.PI / 2);
      sceneRoot.quaternion.multiply(tilt);
      sceneRoot.updateWorldMatrix(true, true);
    }
  }
  console.log('✅ Upright orientation applied');

  // 2) Center to origin (X, Z)
  const box1 = computeMeshWorldBox(sceneRoot);
  const center = new THREE.Vector3();
  box1.getCenter(center);
  // Only center X and Z, keep Y positioning for next step
  sceneRoot.position.x -= center.x;
  sceneRoot.position.z -= center.z;
  sceneRoot.updateWorldMatrix(true, true);
  console.log('✅ Centered to origin (X,Z)');

  // 3) Snap bottom to floor (Y = 0)
  const box2 = computeMeshWorldBox(sceneRoot);
  sceneRoot.position.y = -box2.min.y + 0.5; // Set so bottom touches y=0
  sceneRoot.updateWorldMatrix(true, true);
  console.log('✅ Snapped to floor (Y=0)');

  // 4) Uniform scale normalization
  const box3 = computeMeshWorldBox(sceneRoot);
  const size = new THREE.Vector3();
  box3.getSize(size);

  // Always use footprint (X,Z) for consistent sizing unless preferHeight is true
  const basis = preferHeight ? size.y : Math.max(size.x, size.z);

  if (basis > 1e-6) {
    let scale = targetFootprint / basis;
    // Allow very large models to shrink sufficiently in preview
    const MIN_SCALE = 1.0; // was 0.1
    const MAX_SCALE = 5;
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
    sceneRoot.scale.setScalar(clampedScale);
    sceneRoot.updateWorldMatrix(true, true);
    console.log(`✅ Scaled by ${clampedScale.toFixed(3)} (original: ${scale.toFixed(3)}, target footprint: ${targetFootprint})`);
  }

  // Final measurements
>>>>>>> 7c3ad3d (fix: 업로드파일, glb오류 수정)
  const finalBox = computeMeshWorldBox(sceneRoot);
  const center = new THREE.Vector3();
  finalBox.getCenter(center);

<<<<<<< HEAD
  // 실제 발바닥(최하단 버텍스)을 찾아서 Y=0에 정확히 맞춤
  const lowestY = findLowestVertexY(sceneRoot);
  const boundingBoxMinY = finalBox.min.y;

  sceneRoot.position.set(
    -center.x,
    -lowestY,  // 바운딩박스가 아닌 실제 최하단 버텍스 사용
    -center.z
  );
  sceneRoot.updateWorldMatrix(true, true);
  console.log(`✅ Position normalized: centered (X,Z) and grounded`);
  console.log(`   📊 Bounding box min Y: ${boundingBoxMinY.toFixed(3)}`);
  console.log(`   📊 Actual lowest vertex Y: ${lowestY.toFixed(3)}`);
  console.log(`   📊 Difference: ${(boundingBoxMinY - lowestY).toFixed(3)}`);

  // 검증: 정규화 후 실제로 가장 낮은 점이 Y=0인지 확인
  const verifyLowestY = findLowestVertexY(sceneRoot);
  console.log(`   ✅ After positioning, lowest vertex Y: ${verifyLowestY.toFixed(6)} (should be ~0.000)`);

  // ==================== 최종 측정 ====================
  const resultBox = computeMeshWorldBox(sceneRoot);
  const resultSize = new THREE.Vector3();
  resultBox.getSize(resultSize);

  const maxDimension = Math.max(resultSize.x, resultSize.y, resultSize.z);
  if (maxDimension < 1e-4) {
    resultSize.setScalar(1);
    console.warn('⚠️ Model too small, using default size');
  }

  console.log('🎯 Normalization complete:', {
    size: `${resultSize.x.toFixed(2)} × ${resultSize.y.toFixed(2)} × ${resultSize.z.toFixed(2)}`,
    footprint: Math.max(resultSize.x, resultSize.z).toFixed(2),
    position: `(${sceneRoot.position.x.toFixed(2)}, ${sceneRoot.position.y.toFixed(2)}, ${sceneRoot.position.z.toFixed(2)})`
  });

  return {
    finalBox: resultBox,
    finalSize: resultSize
  };
=======
  // Ensure valid dimensions
  const maxDim = Math.max(finalSize.x, finalSize.y, finalSize.z);
  if (maxDim < 1e-4) {
    finalSize.setScalar(1);
    console.warn('⚠️ Model too small, using default size');
  }

  console.log('🎯 Final normalized size:', {
    x: finalSize.x.toFixed(3),
    y: finalSize.y.toFixed(3),
    z: finalSize.z.toFixed(3),
    footprint: Math.max(finalSize.x, finalSize.z).toFixed(3)
  });

  return { finalBox, finalSize };
>>>>>>> 7c3ad3d (fix: 업로드파일, glb오류 수정)
}