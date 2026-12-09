uniform float uTime;
uniform vec3 uColor;
uniform float uPhase;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);

  // Làm mờ rìa hình nón kiểu Fresnel để không lộ cạnh sắc
  float edgeFade = pow(abs(dot(N, V)), 2.2);
  // Làm mờ hai đầu trên và dưới của tia sáng
  float verticalFade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
  // Gợn cường độ nhẹ như ánh sáng xuyên qua sóng mặt biển
  float shimmer = 0.65 + 0.35 * sin(vUv.x * 18.84 + uTime * 0.45 + uPhase);

  float alpha = edgeFade * verticalFade * shimmer * 0.11;
  gl_FragColor = vec4(uColor, alpha);
}
