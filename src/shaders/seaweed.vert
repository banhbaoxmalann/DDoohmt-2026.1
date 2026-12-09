attribute float aPhase;
attribute vec3 aColor;

uniform float uTime;

varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vColor = aColor;

  vec3 pos = position;
  // Chân lá (uv.y = 0) đứng yên; ngọn lá (uv.y = 1) đung đưa theo sóng sin bậc 2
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
