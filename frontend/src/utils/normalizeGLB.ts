// normalizeGLB.ts - 메모리 누수 문제 해결 버전

import * as THREE from "three";

export type NormalizeOptions = {
  targetFootprint?: number; // 목표 바닥 면적 (기본값: 1.0)
  preferHeight?: boolean; // true면 높이 기준으로 스케일링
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
      const sampleStep =
        positions.count > 10000 ? Math.ceil(positions.count / 5000) : 1;

      for (let i = 0; i < positions.count; i += sampleStep) {
        vertex
          .set(positions.getX(i), positions.getY(i), positions.getZ(i))
          .applyMatrix4(obj.matrixWorld);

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
    console.warn("⚠️ No vertices found, using bounding box minimum");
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
export function chooseOptimalOrientation(
  root: THREE.Object3D
): THREE.Quaternion {
  const originalQuaternion = root.quaternion.clone();
  const createQuaternion = (euler: THREE.Euler) =>
    new THREE.Quaternion().setFromEuler(euler);

  const candidates = [
    originalQuaternion.clone(),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(Math.PI / 2, 0, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(-Math.PI / 2, 0, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, 0, Math.PI / 2))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, 0, -Math.PI / 2))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(Math.PI, 0, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, 0, Math.PI))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, Math.PI / 2, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, -Math.PI / 2, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(0, Math.PI, 0))),
    originalQuaternion
      .clone()
      .multiply(createQuaternion(new THREE.Euler(Math.PI / 2, Math.PI / 2, 0))),
    originalQuaternion
      .clone()
      .multiply(
        createQuaternion(new THREE.Euler(Math.PI / 2, -Math.PI / 2, 0))
      ),
    originalQuaternion
      .clone()
      .multiply(
        createQuaternion(new THREE.Euler(-Math.PI / 2, Math.PI / 2, 0))
      ),
    originalQuaternion
      .clone()
      .multiply(
        createQuaternion(new THREE.Euler(-Math.PI / 2, -Math.PI / 2, 0))
      ),
  ];

  let bestQuaternion = candidates[0];
  let bestScore = -Infinity;
  let bestIndex = 0;

  // console.log("🔄 Testing orientation candidates...");

  // Evaluate directly on the real root: set quat → update matrix → score → restore
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const prev = root.quaternion.clone();

    root.quaternion.copy(candidate);
    root.updateWorldMatrix(true, true);

    const score = evaluateOrientationScore(root, i);

    if (score > bestScore) {
      bestScore = score;
      bestQuaternion = candidate.clone();
      bestIndex = i;
    }

    // restore for next iteration
    root.quaternion.copy(prev);
    root.updateWorldMatrix(true, true);
  }

  // ensure the original orientation is restored before returning
  root.quaternion.copy(originalQuaternion);
  root.updateWorldMatrix(true, true);

  // console.log(`✅ Best orientation: Candidate ${bestIndex} with score ${bestScore.toFixed(2)}`);
  return bestQuaternion;
}

/**
 * 특정 자세에 대한 점수를 계산하는 함수
 */
function evaluateOrientationScore(
  root: THREE.Object3D,
  candidateIndex: number
): number {
  const box = computeMeshWorldBox(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.x < 1e-6 || size.y < 1e-6 || size.z < 1e-6) {
    // console.log(`❌ Candidate ${candidateIndex}: Invalid size`);
    return -1000;
  }

  const height = size.y;
  const width = Math.max(size.x, size.z);
  const minY = box.min.y;

  const groundContact = 1 - Math.min(1, Math.abs(minY) / (height + 1e-6));
  const uprightness =
    height > width ? height / width - 1 : -(width / height - 1);
  const centerY = (box.min.y + box.max.y) * 0.5;
  const normalizedCenterY = (centerY - box.min.y) / height;
  const stability =
    normalizedCenterY < 0.6
      ? 1
      : Math.max(0, 1 - (normalizedCenterY - 0.6) * 2);

  const forwardVector = new THREE.Vector3(0, 0, -1).applyQuaternion(
    root.quaternion
  );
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

  const footLikeness =
    totalVertexCount > 0 ? bottomVertexCount / totalVertexCount : 0.5;

  const finalScore =
    groundContact * 10 +
    uprightness * 5 +
    stability * 5 +
    footLikeness * 4 +
    forwardFacing * 2 +
    antiUpsideDown;

  // console.log(
  //   `🔍 Candidate ${candidateIndex}: height=${height.toFixed(2)}, ground=${groundContact.toFixed(
  //     2
  //   )}, upright=${uprightness.toFixed(2)}, stable=${stability.toFixed(2)}, foot=${footLikeness.toFixed(
  //     2
  //   )}, forward=${forwardFacing.toFixed(2)}, score=${finalScore.toFixed(2)}`
  // );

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
  options: NormalizeOptions = {}
): NormalizeResult {
  const { targetFootprint = 1.08, preferHeight = false } = options;

  // console.log("🔄 Starting GLB normalization...");

  // ==================== 1단계: 올바른 방향으로 회전 ====================
  const optimalQuaternion = chooseOptimalOrientation(sceneRoot);
  sceneRoot.quaternion.copy(optimalQuaternion);
  sceneRoot.updateWorldMatrix(true, true);
  // console.log("✅ Optimal orientation applied");

  // === Force consistent facing (-Z) with yaw-only and ensure Y-up ===
  {
    // Current forward projected onto XZ
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(
      sceneRoot.quaternion
    );
    fwd.y = 0; // remove pitch
    if (fwd.lengthSq() > 1e-8) {
      fwd.normalize();
      // desired forward on XZ is (0,0,-1)
      const yaw = Math.atan2(fwd.x, -fwd.z); // angle to rotate back to -Z
      const yawCorr = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        -yaw
      );
      sceneRoot.quaternion.premultiply(yawCorr);
      sceneRoot.updateWorldMatrix(true, true);
    }

    // If up is inverted, flip around Z to keep feet on floor
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sceneRoot.quaternion);
    if (up.y < 0) {
      const flipZ = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, 1),
        Math.PI
      );
      sceneRoot.quaternion.premultiply(flipZ);
      sceneRoot.updateWorldMatrix(true, true);
    }
  }

  // ==================== 2단계: 크기 정규화 ====================
  const boxForScale = computeMeshWorldBox(sceneRoot);
  const sizeForScale = new THREE.Vector3();
  boxForScale.getSize(sizeForScale);

  const scalingBasis = preferHeight
    ? sizeForScale.y
    : Math.max(sizeForScale.x, sizeForScale.z);

  if (scalingBasis > 1e-6) {
    const scale = targetFootprint / scalingBasis;
    const MIN_SCALE = 0.1;
    const MAX_SCALE = 2.0;
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));

    sceneRoot.scale.setScalar(clampedScale);
    sceneRoot.updateWorldMatrix(true, true);
    // console.log(`✅ Scale applied: ${clampedScale.toFixed(3)} (original: ${scale.toFixed(3)}), scalingBasis: ${scalingBasis.toFixed(3)}`);
  }

  // ==================== 3단계: 위치 정규화 (중심 + 실제 발바닥 바닥 고정) ====================
  const finalBox = computeMeshWorldBox(sceneRoot);
  const center = new THREE.Vector3();
  finalBox.getCenter(center);

  // 실제 발바닥(최하단 버텍스)을 찾아서 Y=0에 정확히 맞춤
  const lowestY = findLowestVertexY(sceneRoot);
  const boundingBoxMinY = finalBox.min.y;

  sceneRoot.position.set(-center.x, -lowestY, -center.z);
  // X/Z are now exactly 0 in world; Y grounded to lowest vertex at 0
  sceneRoot.updateWorldMatrix(true, true);
  // console.log(`✅ Position normalized: centered (X,Z) and grounded`);
  // console.log(`   📊 Bounding box min Y: ${boundingBoxMinY.toFixed(3)}`);
  // console.log(`   📊 Actual lowest vertex Y: ${lowestY.toFixed(3)}`);
  // console.log(`   📊 Difference: ${(boundingBoxMinY - lowestY).toFixed(3)}`);

  // 검증: 정규화 후 실제로 가장 낮은 점이 Y=0인지 확인
  const verifyLowestY = findLowestVertexY(sceneRoot);
  // console.log(
  //   `   ✅ After positioning, lowest vertex Y: ${verifyLowestY.toFixed(6)} (should be ~0.000)`
  // );

  // ==================== 최종 측정 ====================
  const resultBox = computeMeshWorldBox(sceneRoot);
  const resultSize = new THREE.Vector3();
  resultBox.getSize(resultSize);

  const maxDimension = Math.max(resultSize.x, resultSize.y, resultSize.z);
  if (maxDimension < 1e-4) {
    resultSize.setScalar(1);
    console.warn("⚠️ Model too small, using default size");
  }

  // console.log("🎯 Normalization complete:", {
  //   size: `${resultSize.x.toFixed(2)} × ${resultSize.y.toFixed(2)} × ${resultSize.z.toFixed(2)}`,
  //   footprint: Math.max(resultSize.x, resultSize.z).toFixed(2),
  //   position: `(${sceneRoot.position.x.toFixed(2)}, ${sceneRoot.position.y.toFixed(
  //     2
  //   )}, ${sceneRoot.position.z.toFixed(2)})`,
  // });

  return {
    finalBox: resultBox,
    finalSize: resultSize,
  };
}
