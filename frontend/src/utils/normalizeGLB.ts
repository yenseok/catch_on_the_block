

import * as THREE from "three";

export type NormalizeOptions = {
  targetFootprint?: number; // default footprint size
  preferHeight?: boolean;   // if true, scale based on height instead of x/z footprint
};

export function computeMeshWorldBox(root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateWorldMatrix(true, true);
  root.traverse((o: any) => {
    if (o.isMesh && o.geometry) {
      o.geometry.computeBoundingBox?.();
      if (o.geometry.boundingBox) {
        tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.union(tmp);
      }
    }
  });
  return box;
}

export function chooseUprightQuaternion(root: THREE.Object3D): THREE.Quaternion {
  const orig = root.quaternion.clone();
  const q = (e: THREE.Euler) => new THREE.Quaternion().setFromEuler(e);
  const cands = [
    orig,
    orig.clone().multiply(q(new THREE.Euler(Math.PI / 2, 0, 0))),
    orig.clone().multiply(q(new THREE.Euler(-Math.PI / 2, 0, 0))),
    orig.clone().multiply(q(new THREE.Euler(0, 0, Math.PI / 2))),
    orig.clone().multiply(q(new THREE.Euler(0, 0, -Math.PI / 2))),
    orig.clone().multiply(q(new THREE.Euler(Math.PI, 0, 0))),
    orig.clone().multiply(q(new THREE.Euler(0, 0, Math.PI))),
  ];

  const scorePose = (quat: THREE.Quaternion) => {
    root.quaternion.copy(quat);
    root.updateWorldMatrix(true, true);
    const box = computeMeshWorldBox(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const verticality = size.y - Math.max(size.x, size.z);
    const minY = box.min.y;
    const eps = Math.max(0.0015, Math.min(0.012, size.y * 0.01));
    const contactHint = 1 - Math.min(1, Math.abs(minY) / (size.y + 1e-6));
    return contactHint * 2.0 + verticality * 0.02;
  };

  let best = cands[0];
  let bestScore = -Infinity;
  for (const cand of cands) {
    const s = scorePose(cand);
    if (s > bestScore) {
      bestScore = s;
      best = cand;
    }
  }
  return best;
}

export function normalizeGLB(
  sceneRoot: THREE.Object3D,
  opts: NormalizeOptions = {}
) {
  const { targetFootprint = 1.0, preferHeight = false } = opts;

  // 1) Apply upright quaternion
  const q = chooseUprightQuaternion(sceneRoot);
  sceneRoot.quaternion.copy(q);
  sceneRoot.updateWorldMatrix(true, true);

  // 2) Center to origin
  const box1 = computeMeshWorldBox(sceneRoot);
  const center = new THREE.Vector3();
  box1.getCenter(center);
  sceneRoot.position.sub(center);
  sceneRoot.updateWorldMatrix(true, true);

  // 3) Snap to floor
  const box2 = computeMeshWorldBox(sceneRoot);
  const minY = box2.min.y;
  sceneRoot.position.y -= minY;
  sceneRoot.updateWorldMatrix(true, true);

  // 4) Scale normalization
  const box3 = computeMeshWorldBox(sceneRoot);
  const size = new THREE.Vector3();
  box3.getSize(size);
  const basis = preferHeight ? size.y || 1 : Math.max(size.x, size.z) || 1;
  const scale = targetFootprint / basis;
  sceneRoot.scale.setScalar(scale);
  sceneRoot.updateWorldMatrix(true, true);

  // Final box & size
  const finalBox = computeMeshWorldBox(sceneRoot);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  return { finalBox, finalSize };
}