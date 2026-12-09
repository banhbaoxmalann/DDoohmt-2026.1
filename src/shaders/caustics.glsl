vec2 hash22(vec2 p) {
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
