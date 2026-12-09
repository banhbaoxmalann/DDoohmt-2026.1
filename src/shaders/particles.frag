varying float vType;
varying float vAlpha;

void main() {
  vec2 centered = gl_PointCoord - 0.5;
  float r = length(centered);
  if (r > 0.5) discard;

  // Tuyết biển: chấm sáng mềm | Bong bóng: viền sáng rỗng tâm
  float snowShape = smoothstep(0.5, 0.08, r);
  float bubbleRim = smoothstep(0.5, 0.36, r) * (0.28 + 0.72 * smoothstep(0.18, 0.38, r));
  float alpha = mix(snowShape * 0.55, bubbleRim * 0.72, vType) * vAlpha;

  vec3 col = mix(vec3(0.45, 0.85, 1.0), vec3(0.75, 0.96, 1.0), vType);
  gl_FragColor = vec4(col, alpha);
}
