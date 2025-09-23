uniform sampler2D uTexture;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;

varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vec4 textureColor = texture2D(uTexture, vUv);

  // 텍스처의 알파를 사용해서 마스킹
  float alpha = textureColor.a;

  // 맥동 효과 - 시간에 따른 사인파
  float pulse = sin(uTime * 3.0) * 0.3 + 0.7;

  // 중심에서 바깥쪽으로 갈수록 페이드 아웃
  float dist = distance(vUv, vec2(0.5));
  float radialFade = 1.0 - smoothstep(0.3, 0.5, dist);

  // 글로우 효과를 위한 추가 강도
  float glow = pulse * radialFade;

  vec3 finalColor = uColor * glow * 2.0;
  float finalAlpha = alpha * uOpacity * glow;

  gl_FragColor = vec4(finalColor, finalAlpha);
}