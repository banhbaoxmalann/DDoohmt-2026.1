attribute float aSeed;
attribute float aType; // 0.0 = tuyết biển trôi nhẹ, 1.0 = bong bóng nổi lên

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

  // Cuộn vòng vị trí hạt trên GPU — không tốn CPU cập nhật mảng mỗi khung hình
  vec3 wrapped = mod(position + drift + boxSize * 0.5, boxSize) - boxSize * 0.5;
  wrapped.y += 11.0;

  vec4 mvPosition = modelViewMatrix * vec4(wrapped, 1.0);
  float dist = length(mvPosition.xyz);

  // Làm mờ hạt quá gần hoặc quá xa camera
  vAlpha = smoothstep(2.0, 5.5, dist) * smoothstep(38.0, 14.0, dist);

  float baseSize = mix(18.0, 32.0, aType);
  gl_PointSize = clamp(baseSize * uPixelRatio * (1.0 / max(-mvPosition.z, 1.0)), 1.5, 22.0);
  gl_Position = projectionMatrix * mvPosition;
}
