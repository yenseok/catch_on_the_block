uniform float uTime;
uniform float uSize;

attribute float aRandom;
attribute float aLifetime;

varying float vOpacity;

void main() {
  vec3 pos = position;

  // 위쪽으로 떠오르는 애니메이션
  float lifeProgress = mod(uTime * 0.5 + aRandom * 5.0, aLifetime) / aLifetime;
  pos.y += lifeProgress * 3.0;

  // 랜덤한 흔들림
  pos.x += sin(uTime * 2.0 + aRandom * 10.0) * 0.1;
  pos.z += cos(uTime * 1.5 + aRandom * 8.0) * 0.1;

  // 투명도 계산 (시작과 끝에서 페이드)
  vOpacity = sin(lifeProgress * 3.14159) * 0.8;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  // 거리에 따른 크기 조절
  gl_PointSize = uSize * (300.0 / -mvPosition.z);
}