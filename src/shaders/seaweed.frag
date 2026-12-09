uniform vec3 uFogColor;
uniform vec3 uSigma;

varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  // Tạo dáng lá thuôn nhọn dần về ngọn
  float halfWidth = mix(0.5, 0.08, vUv.y);
  if (abs(vUv.x - 0.5) > halfWidth) discard;

  // Chuyển màu từ gốc tối lên ngọn sáng phát quang nhẹ
  vec3 baseCol = mix(vColor * 0.3, vColor * 1.35, vUv.y);
  float tipGlow = smoothstep(0.68, 1.0, vUv.y) * 1.35;
  vec3 finalCol = baseCol + vec3(0.0, 0.85, 0.95) * tipGlow;

  // Áp dụng Beer-Lambert đồng bộ với đáy biển
  float d = length(vWorldPos - cameraPosition);
  vec3 transmittance = exp(-uSigma * d);
  finalCol = finalCol * transmittance + uFogColor * (1.0 - transmittance);

  gl_FragColor = vec4(finalCol, 1.0);
}
