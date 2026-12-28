export const skyDomeVert = /* glsl */ `varying vec3 vDir;

void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const skyDomeFrag = /* glsl */ `uniform vec3 uBottomColor;
uniform vec3 uHorizonColor;
uniform vec3 uZenithColor;
uniform float uTime;

varying vec3 vDir;

void main() {
  vec3 dir = normalize(vDir);
  float h = dir.y;

  // Pha màu từ đáy thẳm -> đường chân trời -> ánh nước trên cao
  vec3 col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, -0.55, h));
  col = mix(col, uZenithColor, smoothstep(-0.05, 0.78, h));

  // Vệt ánh sáng mặt biển mờ ảo ngay trên đỉnh đầu (cửa sổ Snell)
  float snellWindow = pow(max(h, 0.0), 6.0);
  float shimmer = 0.92 + 0.08 * sin(uTime * 1.1 + dir.x * 6.0 + dir.z * 6.0);
  col += vec3(0.06, 0.28, 0.38) * snellWindow * shimmer;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const causticsGlsl = /* glsl */ `vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float voronoiEdge(vec2 uv, float t) {
  vec2 n = floor(uv);
  vec2 f = fract(uv);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      o = 0.5 + 0.45 * sin(t + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      md = min(md, d);
    }
  }
  return sqrt(md);
}

float computeCaustics(vec2 worldXZ, float t) {
  float c1 = voronoiEdge(worldXZ + vec2(t * 0.14, t * 0.08), t * 0.9);
  float c2 = voronoiEdge(worldXZ * 1.25 - vec2(t * 0.11, -t * 0.12), t * 0.75);
  float ridge = pow(clamp(min(c1, c2) * 1.15, 0.0, 1.0), 3.2);
  return ridge;
}
`;

export const seaweedVert = /* glsl */ `attribute float aPhase;
attribute vec3 aColor;

uniform float uTime;

varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vColor = aColor;

  vec3 pos = position;
  float sway = sin(uTime * 1.6 + aPhase + pos.y * 1.1) * 0.35 * (uv.y * uv.y);
  float swayZ = cos(uTime * 1.1 + aPhase * 1.3 + pos.y * 0.9) * 0.18 * (uv.y * uv.y);
  pos.x += sway;
  pos.z += swayZ;

  #ifdef USE_INSTANCING
    vec4 worldPosition = modelMatrix * instanceMatrix * vec4(pos, 1.0);
  #else
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  #endif

  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const seaweedFrag = /* glsl */ `uniform vec3 uFogColor;
uniform vec3 uSigma;

varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  float halfWidth = mix(0.5, 0.08, vUv.y);
  if (abs(vUv.x - 0.5) > halfWidth) discard;

  vec3 baseCol = mix(vColor * 0.3, vColor * 1.35, vUv.y);
  float tipGlow = smoothstep(0.68, 1.0, vUv.y) * 1.15;
  vec3 finalCol = baseCol + vec3(0.0, 0.75, 0.85) * tipGlow;

  float d = length(vWorldPos - cameraPosition);
  vec3 transmittance = exp(-uSigma * d);
  finalCol = finalCol * transmittance + uFogColor * (1.0 - transmittance);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export const particlesVert = /* glsl */ `attribute float aSeed;
attribute float aType;

uniform float uTime;
uniform float uPixelRatio;

varying float vType;
varying float vAlpha;

void main() {
  vType = aType;

  vec3 boxSize = vec3(56.0, 26.0, 56.0);
  float verticalSpeed = mix(-0.16, 1.35, aType);
  vec3 drift = vec3(
    sin(uTime * 0.35 + aSeed * 6.283) * 1.1,
    uTime * verticalSpeed,
    cos(uTime * 0.28 + aSeed * 6.283) * 1.1
  );

  vec3 wrapped = mod(position + drift + boxSize * 0.5, boxSize) - boxSize * 0.5;
  wrapped.y += 11.0;

  vec4 mvPosition = modelViewMatrix * vec4(wrapped, 1.0);
  float dist = length(mvPosition.xyz);

  vAlpha = smoothstep(2.0, 5.5, dist) * smoothstep(38.0, 14.0, dist);

  float baseSize = mix(18.0, 32.0, aType);
  gl_PointSize = clamp(baseSize * uPixelRatio * (1.0 / max(-mvPosition.z, 1.0)), 1.5, 22.0);
  gl_Position = projectionMatrix * mvPosition;
}
`;

export const particlesFrag = /* glsl */ `varying float vType;
varying float vAlpha;

void main() {
  vec2 centered = gl_PointCoord - 0.5;
  float r = length(centered);
  if (r > 0.5) discard;

  float snowShape = smoothstep(0.5, 0.08, r);
  float bubbleRim = smoothstep(0.5, 0.36, r) * (0.28 + 0.72 * smoothstep(0.18, 0.38, r));
  float alpha = mix(snowShape * 0.55, bubbleRim * 0.72, vType) * vAlpha;

  vec3 col = mix(vec3(0.45, 0.85, 1.0), vec3(0.75, 0.96, 1.0), vType);
  gl_FragColor = vec4(col, alpha);
}
`;

export const lightRayVert = /* glsl */ `varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const lightRayFrag = /* glsl */ `uniform float uTime;
uniform vec3 uColor;
uniform float uPhase;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float edgeFade = pow(abs(dot(N, V)), 2.2);
  float verticalFade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
  float shimmer = 0.65 + 0.35 * sin(vUv.x * 18.84 + uTime * 0.45 + uPhase);

  float alpha = edgeFade * verticalFade * shimmer * 0.11;
  gl_FragColor = vec4(uColor, alpha);
}
`;
