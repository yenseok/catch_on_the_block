uniform float uTime;
uniform vec3 uColor;

varying float vOpacity;

void main() {
  // 원형 파티클 모양
  vec2 center = gl_PointCoord - vec2(0.5);
  float dist = length(center);

  // 원형 마스크
  float alpha = 1.0 - smoothstep(0.3, 0.5, dist);

  // 반짝임 효과
  float twinkle = sin(uTime * 10.0 + gl_FragCoord.x * 0.1 + gl_FragCoord.y * 0.1) * 0.3 + 0.7;

  vec3 finalColor = uColor * twinkle * 1.5;
  float finalAlpha = alpha * vOpacity;

  gl_FragColor = vec4(finalColor, finalAlpha);
}